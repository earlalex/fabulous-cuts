import { describe, it, expect, vi } from 'vitest';
import { onRequestPost as stripeWebhookPost, verifyStripeSignature } from '../../functions/api/stripe-webhook.js';
import { onRequestGet as downloadGet, sanitizeDownloadFilename } from '../../functions/api/download.js';
import { onRequestPost as completeSetupPost } from '../../functions/api/complete-setup.js';
import { onRequestPost as smsWebhookPost, escapeXml as escapeSmsXml } from '../../functions/api/sms-webhook.js';
import { onRequestPost as voiceWebhookPost, escapeXml as escapeVoiceXml } from '../../functions/api/voice-webhook.js';
import { onRequestPost as vtScanPost } from '../../functions/api/virustotal-scan.js';

async function signStripeBody(rawBody, secret, timestamp = Math.floor(Date.now() / 1000)) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(`${timestamp}.${rawBody}`));
  const hex = Array.from(new Uint8Array(sigBuf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  return `t=${timestamp},v1=${hex}`;
}

describe('Backend Security Hardening — Cloudflare Pages Functions', () => {
  it('stripe-webhook.js: fails closed when STRIPE_WEBHOOK_SECRET or signature is missing/invalid, accepts valid HMAC-SHA256', async () => {
    const rawBody = JSON.stringify({ type: 'ping', data: { object: {} } });
    const secret = 'whsec_test_crypto_secret_12345';

    // 1. Missing webhook secret -> 500 fail closed
    const resNoSecret = await stripeWebhookPost({
      request: new Request('https://example.com/api/stripe-webhook', { method: 'POST', body: rawBody }),
      env: { STRIPE_SECRET_KEY: 'sk_test_dummy' },
    });
    expect(resNoSecret.status).toBe(500);

    // 2. Missing signature header -> 400
    const resNoSig = await stripeWebhookPost({
      request: new Request('https://example.com/api/stripe-webhook', { method: 'POST', body: rawBody }),
      env: { STRIPE_SECRET_KEY: 'sk_test_dummy', STRIPE_WEBHOOK_SECRET: secret },
    });
    expect(resNoSig.status).toBe(400);

    // 3. Invalid HMAC signature -> 400
    const resBadSig = await stripeWebhookPost({
      request: new Request('https://example.com/api/stripe-webhook', {
        method: 'POST',
        headers: { 'stripe-signature': `t=${Math.floor(Date.now() / 1000)},v1=deadbeef` },
        body: rawBody,
      }),
      env: { STRIPE_SECRET_KEY: 'sk_test_dummy', STRIPE_WEBHOOK_SECRET: secret },
    });
    expect(resBadSig.status).toBe(400);

    // 4. Stale timestamp (>300s) rejected by verifyStripeSignature
    const staleSig = await signStripeBody(rawBody, secret, Math.floor(Date.now() / 1000) - 600);
    expect(await verifyStripeSignature(rawBody, staleSig, secret)).toBe(false);

    // 5. Valid cryptographic HMAC-SHA256 signature -> 200
    const validSig = await signStripeBody(rawBody, secret);
    const resValid = await stripeWebhookPost({
      request: new Request('https://example.com/api/stripe-webhook', {
        method: 'POST',
        headers: { 'stripe-signature': validSig },
        body: rawBody,
      }),
      env: { STRIPE_SECRET_KEY: 'sk_test_dummy', STRIPE_WEBHOOK_SECRET: secret },
    });
    expect(resValid.status).toBe(200);
  });

  it('download.js: validates token against Firestore downloads collection and sanitizes Content-Disposition filename', async () => {
    expect(sanitizeDownloadFilename('../../etc/passwd\r\nX-Evil: 1')).toBe('passwdX-Evil 1');
    expect(sanitizeDownloadFilename('report "2026";evil.pdf')).toBe('report 2026evil.pdf');

    // Malformed path-traversal token rejected with 400
    const badReq = new Request('https://example.com/api/download?fileId=abc12345&email=a@b.com&token=../../secret');
    const badRes = await downloadGet({
      request: badReq,
      env: { FIREBASE_PROJECT_ID: 'proj-1', FIREBASE_API_KEY: 'key-1' },
    });
    expect(badRes.status).toBe(400);

    // Valid token verified & redeemed against Firestore before streaming from Drive
    const origFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async (url, opts) => {
      if (String(url).includes('/documents/downloads/dl_valid_token_999') && (!opts || opts.method !== 'PATCH')) {
        return new Response(
          JSON.stringify({
            updateTime: '2026-12-06T00:00:00Z',
            fields: {
              status: { stringValue: 'ACTIVE' },
              fileId: { stringValue: 'drive_file_12345' },
              userEmail: { stringValue: 'buyer@example.com' },
              fileName: { stringValue: '../"Guide 2026"\r\n.pdf' },
            },
          }),
          { status: 200 }
        );
      }
      if (String(url).includes('/documents/downloads/dl_valid_token_999') && opts?.method === 'PATCH') {
        return new Response('{}', { status: 200 });
      }
      if (String(url).includes('googleapis.com/drive/v3/files/drive_file_12345')) {
        return new Response('PDF_BINARY_DATA', { status: 200, headers: { 'Content-Type': 'application/pdf' } });
      }
      return new Response('Not Found', { status: 404 });
    });

    try {
      const okRes = await downloadGet({
        request: new Request('https://example.com/api/download?fileId=drive_file_12345&email=buyer@example.com&token=valid_token_999'),
        env: { FIREBASE_PROJECT_ID: 'proj-1', FIREBASE_API_KEY: 'key-1', GOOGLE_SERVICE_ACCOUNT_TOKEN: 'goog-tok' },
      });
      expect(okRes.status).toBe(200);
      const disp = okRes.headers.get('Content-Disposition');
      expect(disp).toContain('attachment; filename="Guide 2026.pdf"');
      expect(disp).not.toContain('\r');
      expect(disp).not.toContain('\n');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('virustotal-scan.js: writes audit records to `security_scans` matching firestore.rules', async () => {
    const seenUrls = [];
    const origFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async (url) => {
      seenUrls.push(String(url));
      return new Response('ok', { status: 200 });
    });

    try {
      const res = await vtScanPost({
        request: new Request('https://example.com/api/virustotal-scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'site-audit' }),
        }),
        env: { FIREBASE_PROJECT_ID: 'prod-proj', FIREBASE_API_KEY: 'fb-key' },
      });
      expect(res.status).toBe(200);
      expect(seenUrls.some((u) => u.includes('/documents/security_scans'))).toBe(true);
      expect(seenUrls.some((u) => u.includes('/documents/security_audits'))).toBe(false);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('sms-webhook.js & voice-webhook.js: XML-escape TwiML <Message> and <Say> payloads', async () => {
    const injection = 'Hi </Message><Redirect>https://evil.test</Redirect> & "quotes" <Say>';
    expect(escapeSmsXml(injection)).toBe(
      'Hi &lt;/Message&gt;&lt;Redirect&gt;https://evil.test&lt;/Redirect&gt; &amp; &quot;quotes&quot; &lt;Say&gt;'
    );
    expect(escapeVoiceXml(injection)).toBe(escapeSmsXml(injection));

    const origFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'Safe & <Injected> "reply"' }] } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    try {
      // Twilio SMS webhook returns escaped XML
      const smsRes = await smsWebhookPost({
        request: new Request('https://example.com/api/sms-webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: 'From=%2B15551234567&Body=Hello',
        }),
        env: { ENVIRONMENT: 'development', GEMINI_API_KEY: 'test-gemini-key' },
      });
      expect(smsRes.status).toBe(200);
      const smsXml = await smsRes.text();
      expect(smsXml).toContain('<Message>Safe &amp; &lt;Injected&gt; &quot;reply&quot;</Message>');
      expect(smsXml).not.toContain('<Injected>');

      // Twilio Voice webhook returns escaped XML
      const formBody = new FormData();
      formBody.append('SpeechResult', 'Hello');
      formBody.append('From', '+15551234567');
      const voiceRes = await voiceWebhookPost({
        request: new Request('https://example.com/api/voice-webhook', {
          method: 'POST',
          body: formBody,
        }),
        env: { GEMINI_API_KEY: 'test-gemini-key' },
      });
      expect(voiceRes.status).toBe(200);
      const voiceXml = await voiceRes.text();
      expect(voiceXml).toContain('<Say>Safe &amp; &lt;Injected&gt; &quot;reply&quot;</Say>');
      expect(voiceXml).not.toContain('<Injected>');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('complete-setup.js: supports live test_connection diagnostics and fresh-deployment setup completion with CLI instructions', async () => {
    const testRes = await completeSetupPost({
      request: new Request('https://example.com/api/complete-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'test_connection',
          provider: 'payments',
          credentials: {
            stripeSecretKey: 'sk_test_valid_format_999',
            stripePublishableKey: 'pk_test_valid_format_999',
          },
        }),
      }),
      env: {},
    });
    expect(testRes.status).toBe(200);
    const testJson = await testRes.json();
    expect(testJson.ok).toBe(true);
    expect(JSON.stringify(testJson)).not.toContain('sk_test_valid_format_999');

    // Fresh deployment (FOUNDATION_INSTALLED !== 'true' and no ADMIN_TOKEN) allows first-run completion
    const setupRes = await completeSetupPost({
      request: new Request('https://example.com/api/complete-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isInstalled: true,
          siteTitle: 'Client Portal',
          siteDomain: 'https://client.example.com',
          adminEmail: 'owner@client.example.com',
        }),
      }),
      env: { FOUNDATION_INSTALLED: 'false' },
    });
    expect(setupRes.status).toBe(200);
    const setupJson = await setupRes.json();
    expect(setupJson.success).toBe(true);
    expect(setupJson.secretBindingInstructions.cloudflareCli.length).toBeGreaterThan(0);

    // Already-installed deployment with ADMIN_TOKEN blocks unauthorized requests (403)
    const blockedRes = await completeSetupPost({
      request: new Request('https://example.com/api/complete-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isInstalled: true, siteTitle: 'Hijack' }),
      }),
      env: { FOUNDATION_INSTALLED: 'true', ADMIN_TOKEN: 'super-secret-admin-token' },
    });
    expect(blockedRes.status).toBe(403);
  });
});
