import { describe, it, expect, vi } from 'vitest';
import { onRequestPost as stripeWebhookPost, verifyStripeSignature } from '../../functions/api/stripe-webhook.js';
import { onRequestPost as stripeCheckoutPost } from '../../functions/api/stripe-checkout.js';
import { onRequestGet as downloadGet, sanitizeDownloadFilename } from '../../functions/api/download.js';
import { onRequestPost as completeSetupPost } from '../../functions/api/complete-setup.js';
import { onRequestPost as smsWebhookPost, escapeXml as escapeSmsXml } from '../../functions/api/sms-webhook.js';
import { onRequestPost as voiceWebhookPost, escapeXml as escapeVoiceXml } from '../../functions/api/voice-webhook.js';
import { onRequestPost as vtScanPost } from '../../functions/api/virustotal-scan.js';
import { onRequestPost as zapScanPost } from '../../functions/api/zap-scan.js';
import { onRequestPost as wiseProxyPost } from '../../functions/api/wise-proxy.js';
import { onRequestPost as sparkCooPost } from '../../functions/api/spark-coo.js';
import { onRequestGet as publicConfigGet } from '../../functions/api/public-config.js';
import { onRequest as middlewareRequest } from '../../functions/_middleware.js';
import { onRequestPost as chatBotPost } from '../../functions/api/chat-bot.js';
import { escapeHtml, sanitizeUrl, sanitizeRichHtml, sanitizeCss } from '../../utils/sanitize.js';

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

  it('virustotal-scan.js: enforces admin auth in production and writes audit records to `security_scans` matching firestore.rules', async () => {
    // 1. Unauthenticated production call rejected with 403
    const unauthRes = await vtScanPost({
      request: new Request('https://example.com/api/virustotal-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'site-audit' }),
      }),
      env: { FIREBASE_PROJECT_ID: 'prod-proj', FIREBASE_API_KEY: 'fb-key', ADMIN_TOKEN: 'adm-secret-1' },
    });
    expect(unauthRes.status).toBe(403);

    // 2. Authorized admin call succeeds and writes to security_scans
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
          headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm-secret-1' },
          body: JSON.stringify({ action: 'site-audit' }),
        }),
        env: { FIREBASE_PROJECT_ID: 'prod-proj', FIREBASE_API_KEY: 'fb-key', ADMIN_TOKEN: 'adm-secret-1' },
      });
      expect(res.status).toBe(200);
      expect(seenUrls.some((u) => u.includes('/documents/security_scans'))).toBe(true);
      expect(seenUrls.some((u) => u.includes('/documents/security_audits'))).toBe(false);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('zap-scan.js: enforces admin auth and blocks private/metadata SSRF baseUrl targets', async () => {
    const unauthRes = await zapScanPost({
      request: new Request('https://example.com/api/zap-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test-connection' }),
      }),
      env: { ADMIN_TOKEN: 'adm-secret-1' },
    });
    expect(unauthRes.status).toBe(403);

    const ssrfRes = await zapScanPost({
      request: new Request('https://example.com/api/zap-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'adm-secret-1' },
        body: JSON.stringify({ action: 'test-connection', baseUrl: 'http://169.254.169.254/latest/meta-data/' }),
      }),
      env: { ADMIN_TOKEN: 'adm-secret-1' },
    });
    expect(ssrfRes.status).toBe(400);
  });

  it('wise-proxy.js, spark-coo.js & stripe-checkout.js portal: enforce fail-closed auth in production', async () => {
    const unauthWise = await wiseProxyPost({
      request: new Request('https://example.com/api/wise-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'list_profiles' })
      }),
      env: { WISE_API_KEY: 'wise-key', ADMIN_TOKEN: 'adm-1' }
    });
    expect(unauthWise.status).toBe(403);

    const unauthSpark = await sparkCooPost({
      request: new Request('https://example.com/api/spark-coo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'shift_audit' })
      }),
      env: { GEMINI_API_KEY: 'gem-key', ADMIN_TOKEN: 'adm-1' }
    });
    expect(unauthSpark.status).toBe(403);

    const unauthPortal = await stripeCheckoutPost({
      request: new Request('https://example.com/api/stripe-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'portal', email: 'victim@example.com' })
      }),
      env: { STRIPE_SECRET_KEY: 'sk_test_123', FIREBASE_PROJECT_ID: 'test-foundation-platform' }
    });
    expect(unauthPortal.status).toBe(401);
  });

  it('public-config.js: serves client-safe Firebase/Stripe publishable config and NEVER leaks server secrets', async () => {
    const res = await publicConfigGet({
      env: {
        FIREBASE_PROJECT_ID: 'test-foundation-platform',
        FIREBASE_API_KEY: 'AIzaPublicWebKey',
        STRIPE_PUBLISHABLE_KEY: 'pk_live_public',
        STRIPE_SECRET_KEY: 'sk_live_SUPER_SECRET',
        GEMINI_API_KEY: 'AQ.SUPER_SECRET',
        WISE_API_KEY: 'wise-super-secret',
        ADMIN_TOKEN: 'admin-super-secret',
        FIREBASE_SERVICE_ACCOUNT_JSON: '{"private_key":"-----BEGIN PRIVATE KEY-----SECRET"}'
      }
    });
    expect(res.status).toBe(200);
    const txt = await res.text();
    const json = JSON.parse(txt);
    expect(json.firebase.projectId).toBe('test-foundation-platform');
    expect(json.stripe.publishableKey).toBe('pk_live_public');
    expect(txt).not.toContain('sk_live_SUPER_SECRET');
    expect(txt).not.toContain('AQ.SUPER_SECRET');
    expect(txt).not.toContain('wise-super-secret');
    expect(txt).not.toContain('admin-super-secret');
    expect(txt).not.toContain('BEGIN PRIVATE KEY');
  });

  it('_middleware.js: serves HTTP 200 index.html for SPA deep links when static lookup returns 404', async () => {
    const res = await middlewareRequest({
      request: new Request('https://foundation-5b8.pages.dev/about', { method: 'GET' }),
      env: {
        ASSETS: {
          fetch: async () => new Response('<!DOCTYPE html><html><body>SPA</body></html>', {
            status: 200,
            headers: { 'Content-Type': 'text/html' }
          })
        }
      },
      next: async () => new Response('Not Found', { status: 404 })
    });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('SPA');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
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

      // Twilio Voice webhook rejects unauthenticated production calls (401)
      const unauthVoiceForm = new FormData();
      unauthVoiceForm.append('SpeechResult', 'Hello');
      unauthVoiceForm.append('From', '+15551234567');
      const unauthVoiceRes = await voiceWebhookPost({
        request: new Request('https://example.com/api/voice-webhook', {
          method: 'POST',
          body: unauthVoiceForm,
        }),
        env: { GEMINI_API_KEY: 'test-gemini-key' },
      });
      expect(unauthVoiceRes.status).toBe(401);

      // Twilio Voice webhook returns escaped XML in authorized dev mode
      const formBody = new FormData();
      formBody.append('SpeechResult', 'Hello');
      formBody.append('From', '+15551234567');
      const voiceRes = await voiceWebhookPost({
        request: new Request('https://example.com/api/voice-webhook', {
          method: 'POST',
          body: formBody,
        }),
        env: { ENVIRONMENT: 'development', GEMINI_API_KEY: 'test-gemini-key' },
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

  it('stripe-checkout.js: blocks client-supplied price tampering, enforces Firestore catalog pricing, and blocks open redirects', async () => {
    // 1. Unauthenticated caller supplying raw amount without Stripe priceId or Firestore product -> 400
    const tamperRes = await stripeCheckoutPost({
      request: new Request('https://foundation-5b8.pages.dev/api/stripe-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.1.2.3' },
        body: JSON.stringify({
          lineItems: [{ name: 'Tampered $500 Course', amount: 50, currency: 'USD', quantity: 1 }],
          successUrl: 'https://evil.example.com/phish'
        })
      }),
      env: { STRIPE_SECRET_KEY: 'sk_test_123' }
    });
    expect(tamperRes.status).toBe(400);

    // 2. Caller passes productId -> server ignores client amount (50) and uses Firestore authoritative price (49900) + strips cross-origin redirect
    const origFetch = globalThis.fetch;
    let stripeBody = '';
    globalThis.fetch = vi.fn(async (url, opts) => {
      if (String(url).includes('/documents/content/prod_flagship')) {
        return new Response(JSON.stringify({
          fields: {
            title: { stringValue: 'Flagship Mastery Course' },
            pricing: {
              mapValue: {
                fields: {
                  basePrice: { integerValue: '49900' },
                  currency: { stringValue: 'USD' },
                  paymentType: { stringValue: 'full_upfront' }
                }
              }
            }
          }
        }), { status: 200 });
      }
      if (String(url).includes('api.stripe.com/v1/checkout/sessions')) {
        stripeBody = String(opts?.body || '');
        return new Response(JSON.stringify({ url: 'https://checkout.stripe.com/c/pay/cs_test_ok' }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    });

    try {
      const okRes = await stripeCheckoutPost({
        request: new Request('https://foundation-5b8.pages.dev/api/stripe-checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.1.2.4' },
          body: JSON.stringify({
            productId: 'prod_flagship',
            amount: 50, // attacker trying to pay $0.50!
            successUrl: 'https://evil.example.com/steal'
          })
        }),
        env: {
          STRIPE_SECRET_KEY: 'sk_test_123',
          FIREBASE_PROJECT_ID: 'proj-1',
          FIREBASE_API_KEY: 'key-1'
        }
      });
      expect(okRes.status).toBe(200);
      expect(stripeBody).toContain('unit_amount%5D=49900');
      expect(stripeBody).not.toContain('unit_amount%5D=50');
      expect(stripeBody).not.toContain('evil.example.com');
      expect(stripeBody).toContain('https%3A%2F%2Ffoundation-5b8.pages.dev%2Faccount');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('chat-bot.js: enforces message length cap, ignores untrusted client API keys, and caps public maxOutputTokens', async () => {
    // 1. Oversized prompt rejected with 400
    const longRes = await chatBotPost({
      request: new Request('https://foundation-5b8.pages.dev/api/chat-bot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.9.9.1' },
        body: JSON.stringify({ message: 'A'.repeat(2500) })
      }),
      env: { GEMINI_API_KEY: 'server-gemini-key' }
    });
    expect(longRes.status).toBe(400);

    // 2. Anonymous caller cannot proxy through a client-supplied key and gets capped maxOutputTokens=1024
    const origFetch = globalThis.fetch;
    let capturedUrl = '';
    let capturedPayload = null;
    globalThis.fetch = vi.fn(async (url, opts) => {
      capturedUrl = String(url);
      capturedPayload = JSON.parse(opts.body);
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Hello!' }] } }] }), { status: 200 });
    });

    try {
      const okRes = await chatBotPost({
        request: new Request('https://foundation-5b8.pages.dev/api/chat-bot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.9.9.2' },
          body: JSON.stringify({
            message: 'Hello support',
            isAdmin: true,
            aiConfig: { geminiApiKey: 'attacker-proxied-key' }
          })
        }),
        env: { GEMINI_API_KEY: 'server-gemini-key' }
      });
      expect(okRes.status).toBe(200);
      expect(capturedUrl).toContain('key=server-gemini-key');
      expect(capturedUrl).not.toContain('attacker-proxied-key');
      expect(capturedUrl).toContain('gemini-3.5-flash-lite');
      expect(capturedPayload.generationConfig.maxOutputTokens).toBe(1024);
      expect(capturedPayload.generationConfig.thinkingConfig).toEqual({ thinkingLevel: 'MINIMAL' });
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('chat-bot.js: streams SSE deltas cleanly and deduplicates trailing user turn', async () => {
    const origFetch = globalThis.fetch;
    let capturedBody = null;
    globalThis.fetch = vi.fn(async (_url, init) => {
      capturedBody = JSON.parse(init.body);
      const ssePayload = [
        'data: {"candidates":[{"content":{"parts":[{"text":"Hello "}]}}]}\n\n',
        'data: {"candidates":[{"content":{"parts":[{"text":"world!"}]}}]}\n\n'
      ].join('');
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(ssePayload));
          controller.close();
        }
      });
      return new Response(stream, {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' }
      });
    });

    try {
      const res = await chatBotPost({
        request: new Request('https://example.com/api/chat-bot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.9.9.9' },
          body: JSON.stringify({
            message: 'Hi there',
            history: [
              { sender: 'user', message: 'Earlier' },
              { sender: 'assistant', message: 'Reply' },
              { sender: 'user', message: 'Hi there' }
            ],
            stream: true
          })
        }),
        env: { GEMINI_API_KEY: 'server-gemini-key' }
      });
      expect(res.status).toBe(200);
      expect(res.headers.get('Content-Type')).toContain('text/event-stream');
      const bodyText = await res.text();
      expect(bodyText).toContain('"delta":"Hello "');
      expect(bodyText).toContain('"delta":"world!"');
      expect(bodyText).toContain('"done":true');
      // Trailing duplicate user turn was stripped
      expect(capturedBody.contents).toHaveLength(3);
      expect(capturedBody.contents[2].parts[0].text).toBe('Hi there');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('chat-bot.js: prefers Cloudflare Workers AI (env.AI) streaming when bound for sub-second edge replies', async () => {
    const cfRun = vi.fn(async () => {
      const sse = 'data: {"response":"Fast "}\n\ndata: {"response":"Edge!"}\n\ndata: [DONE]\n\n';
      return new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(sse));
          controller.close();
        }
      });
    });

    const res = await chatBotPost({
      request: new Request('https://example.com/api/chat-bot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.9.9.11' },
        body: JSON.stringify({ message: 'Ping edge AI', stream: true })
      }),
      env: { AI: { run: cfRun }, GEMINI_API_KEY: 'unused-when-cf-succeeds' }
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/event-stream');
    expect(res.headers.get('X-Chat-Model')).toContain('llama-3.1-8b-instruct');
    const txt = await res.text();
    expect(txt).toContain('"delta":"Fast "');
    expect(txt).toContain('"delta":"Edge!"');
    expect(cfRun).toHaveBeenCalledTimes(1);
  });

  it('complete-setup.js: enforces admin-only auth on clear_placeholder_profiles', async () => {
    const res = await completeSetupPost({
      request: new Request('https://example.com/api/complete-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clear_placeholder_profiles' })
      }),
      env: { FOUNDATION_INSTALLED: 'true', ADMIN_TOKEN: 'super-secret-token', FIREBASE_PROJECT_ID: 'test-foundation-platform' }
    });
    expect(res.status).toBe(403);
  });

  it('utils/sanitize.js: neutralizes XSS payloads in HTML, rich GrapesJS blocks, URLs, and CSS', () => {
    expect(escapeHtml('<script>alert("xss")</script>')).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
    expect(sanitizeUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeUrl('  JaVa\nScRiPt:alert(1)')).toBe('');
    expect(sanitizeUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(sanitizeUrl('https://foundation-5b8.pages.dev/podcast')).toBe('https://foundation-5b8.pages.dev/podcast');

    const dirtyHtml = `<div onclick="alert(1)"><script>steal()</script><img src="x" onerror="pwn()"><a href="javascript:evil()">Click</a><iframe src="https://evil.test"></iframe><p>Safe text</p></div>`;
    const cleanHtml = sanitizeRichHtml(dirtyHtml);
    expect(cleanHtml).not.toContain('<script');
    expect(cleanHtml).not.toContain('<iframe');
    expect(cleanHtml).not.toContain('onclick');
    expect(cleanHtml).not.toContain('onerror');
    expect(cleanHtml).not.toContain('javascript:');
    expect(cleanHtml).toContain('<p>Safe text</p>');

    const dirtyCss = `body { color: red; }</style><script>alert(1)</script><style>`;
    const cleanCss = sanitizeCss(dirtyCss);
    expect(cleanCss).not.toContain('</style>');
    expect(cleanCss).not.toContain('<script>');
  });
});
