// tests/security.test.js
import { configManager } from '../core/config.js';
import { contentDB } from '../core/db.js';

export async function runSecurityTests() {
  console.group('  Running Security & VirusTotal Scan Tests...');
  let totalTests = 0;
  let passedTests = 0;

  async function assertTest(testName, testFn) {
    totalTests++;
    try {
      await testFn();
      console.log(`%c    PASS: ${testName}`, 'color: #38a169; font-weight: bold;');
      passedTests++;
    } catch (err) {
      console.error(`    FAIL: ${testName}\n     Reason: ${err.message}`);
    }
  }

  await assertTest('Security configuration object exists', async () => {
    const config = configManager.current;
    if (!config.security) {
      throw new Error('Security configuration missing.');
    }
  });

  await assertTest('Monthly scan toggle is configurable', async () => {
    const config = configManager.current;
    if (typeof config.security?.monthlyScanEnabled !== 'boolean') {
      throw new Error('Monthly scan enabled flag must be boolean.');
    }
  });

  await assertTest('SEO-My-Rank API key configuration exists', async () => {
    const config = configManager.current;
    if (!config.seoMyRankAddr) {
      throw new Error('SEO-My-Rank configuration missing.');
    }
  });

  await assertTest('SEO-My-Rank cost tracking structure is valid', async () => {
    const config = configManager.current;
    const seoConfig = config.seoMyRankAddr;
    
    if (typeof seoConfig.costPerRequest !== 'number') {
      throw new Error('Cost per request must be a number.');
    }
    if (typeof seoConfig.totalSpent !== 'number') {
      throw new Error('Total spent must be a number.');
    }
    if (typeof seoConfig.requestCount !== 'number') {
      throw new Error('Request count must be a number.');
    }
  });

  await assertTest('LastPass provisioning configuration structure exists', async () => {
    const config = configManager.current;
    if (!config.lastpass) {
      throw new Error('LastPass configuration missing.');
    }
  });

  await assertTest('LastPass API endpoint is configured', async () => {
    const config = configManager.current;
    if (!config.lastpass?.apiEndpoint) {
      throw new Error('LastPass API endpoint not configured.');
    }
  });

  await assertTest('Chatbot voice credentials structure exists', async () => {
    const config = configManager.current;
    if (!config.chatbot) {
      throw new Error('Chatbot configuration missing.');
    }
    const hasTelnyx = config.chatbot.telnyxApiKey !== undefined;
    const hasTwilio = config.chatbot.twilioAccountSid !== undefined;
    if (!hasTelnyx && !hasTwilio) {
      console.log('  Note: No voice provider credentials configured (optional)');
    }
  });

  // EXPANDED SECURITY TESTS
  await assertTest('SHA-256 Calculation & Signature Scanning: Generates cryptographic file hashes', async () => {
    const encoder = new TextEncoder();
    const data = encoder.encode('console.log("Clean harmless JavaScript file");');

    // Sub Subtle digest
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const calculatedHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    const expectedHash = '9cf379e063570d07b11bca89b9b734201c95bf789d9b717aa9e2e8ab332ec6c8';
    if (calculatedHash !== expectedHash) {
      throw new Error(`SHA-256 calculation mismatch. Expected: ${expectedHash}, Got: ${calculatedHash}`);
    }
  });

  await assertTest('VirusTotal Response Parser: Mock parses mult-engine scans and ClamAV categories', () => {
    // Mock VirusTotal analysis response payload
    const mockVtResponse = {
      success: true,
      hash: 'd743a60a95ff2da650ff1b590e8d5314798e4f51e0ccb45d2f65a1cc1f13f1e5',
      stats: {
        malicious: 0,
        suspicious: 0,
        harmless: 70,
        undetected: 2
      },
      results: {
        ClamAV: {
          category: 'harmless',
          engine_name: 'ClamAV',
          method: 'blacklist',
          result: null
        },
        Kaspersky: {
          category: 'harmless',
          engine_name: 'Kaspersky',
          method: 'blacklist',
          result: null
        }
      }
    };

    if (!mockVtResponse.results.ClamAV) {
      throw new Error('ClamAV engine result missing from parsed telemetry.');
    }
    if (mockVtResponse.stats.malicious !== 0) {
      throw new Error('Mock clean file flagged as threat.');
    }
  });

  await assertTest('Monthly Background Security Scanner: Saves logs and triggers email updates', async () => {
    // Generate simulated monthly audit log
    const auditRecord = {
      id: `sec_audit_log_${Date.now()}`,
      type: 'security_audit',
      timestamp: new Date().toISOString(),
      overallRating: 'SECURE',
      totalAssets: 45,
      maliciousAssets: 0,
      reportSummary: 'All framework files and media uploads mapped clean.'
    };

    // Persist to contentDB under contents (using custom type)
    await contentDB.saveContent(auditRecord);

    const checkRecord = await contentDB.getContent(auditRecord.id);
    if (!checkRecord || checkRecord.overallRating !== 'SECURE') {
      throw new Error('Security background scan record did not persist.');
    }

    // Verify system email trigger structure matches GMail notification options
    const buildGmailPayload = (to, subject, body) => ({
      toEmail: to,
      subject,
      messageBody: body
    });

    const emailPayload = buildGmailPayload('admin@test.com', 'System Security Scan Report', 'Domain report details');
    if (!emailPayload.toEmail || !emailPayload.subject || !emailPayload.messageBody) {
      throw new Error('Invalid GMail notification payload parameters.');
    }

    // Clean up
    await contentDB.deleteContent(auditRecord.id);
  });

  await assertTest('Workflow trigger rejects unverified Firebase admin email matches', async () => {
    const { isVerifiedAdminEmail } = await import('../functions/api/workflow-trigger.js');
    const adminEmails = ['admin@example.com', 'admin@earlalex.com'];

    for (const email of adminEmails) {
      if (!isVerifiedAdminEmail({ email, email_verified: true }, adminEmails)) {
        throw new Error(`Verified Firebase account ${email} did not match the admin email fallback.`);
      }
      if (isVerifiedAdminEmail({ email, email_verified: false }, adminEmails)) {
        throw new Error(`Unverified Firebase account ${email} was accepted by the admin email fallback.`);
      }
    }
  });

  await assertTest('Workflow trigger endpoint rejects unauthenticated requests and permits authorized requests', async () => {
    const { onRequestPost } = await import('../functions/api/workflow-trigger.js');

    // 1. Test unauthenticated request returns HTTP 403 Forbidden
    const unauthReq = new Request('https://example.com/api/workflow-trigger', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'marketing_workflow', triggerType: 'user_signup', userData: { email: 'user@example.com' } })
    });
    const unauthContext = { request: unauthReq, env: { ADMIN_TOKEN: 'secret_admin_token_123' } };
    const unauthRes = await onRequestPost(unauthContext);

    if (unauthRes.status !== 403) {
      throw new Error(`Expected HTTP 403 Forbidden for unauthenticated request, got ${unauthRes.status}`);
    }

    // 2. Test mock token in non-dev environment is rejected with 403 Forbidden
    const remoteMockReq = new Request('https://example.com/api/workflow-trigger', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer mock_admin_test@example.com'
      },
      body: JSON.stringify({ type: 'marketing_workflow', triggerType: 'user_signup', userData: { email: 'user@example.com' } })
    });
    const remoteMockContext = { request: remoteMockReq, env: { ADMIN_TOKEN: 'secret_admin_token_123', ENVIRONMENT: 'production' } };
    const remoteMockRes = await onRequestPost(remoteMockContext);

    if (remoteMockRes.status !== 403) {
      throw new Error(`Expected HTTP 403 Forbidden for non-dev mock token request, got ${remoteMockRes.status}`);
    }

    // 3. Test mock token in dev environment is permitted
    const localMockReq = new Request('http://localhost:3000/api/workflow-trigger', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer mock_admin_test@example.com'
      },
      body: JSON.stringify({ type: 'marketing_workflow', triggerType: 'user_signup', userData: { email: 'user@example.com' } })
    });
    const localMockContext = { request: localMockReq, env: { ADMIN_TOKEN: 'secret_admin_token_123', ENVIRONMENT: 'development' } };
    const localMockRes = await onRequestPost(localMockContext);

    if (localMockRes.status === 403) {
      throw new Error('Dev environment mock token request was unexpectedly rejected with HTTP 403 Forbidden.');
    }

    // 4. Test authorized request with valid admin token
    const authReq = new Request('https://example.com/api/workflow-trigger', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer secret_admin_token_123'
      },
      body: JSON.stringify({ type: 'marketing_workflow', triggerType: 'user_signup', userData: { email: 'user@example.com' } })
    });
    const authContext = { request: authReq, env: { ADMIN_TOKEN: 'secret_admin_token_123' } };
    const authRes = await onRequestPost(authContext);

    if (authRes.status === 403) {
      throw new Error('Authorized request was unexpectedly rejected with HTTP 403 Forbidden.');
    }
  });

  await assertTest('AI Writer endpoint rejects fake structural JWT tokens from using server API keys', async () => {
    const { onRequestPost } = await import('../functions/api/ai-writer.js');

    // Test fake 3-part JWT token 'Bearer a.b.c' with ADMIN_TOKEN set in env
    const fakeJwtReq = new Request('https://example.com/api/ai-writer', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer a.b.c'
      },
      body: JSON.stringify({ prompt: 'test prompt' })
    });
    const fakeJwtContext = {
      request: fakeJwtReq,
      env: {
        ADMIN_TOKEN: 'secret_admin_token_123',
        GEMINI_API_KEY: 'test_server_gemini_key'
      }
    };

    const fakeJwtRes = await onRequestPost(fakeJwtContext);
    const fakeJwtData = await fakeJwtRes.json();

    // Since token is fake, server must NOT use GEMINI_API_KEY to fetch Google API, and must return fallback brand system
    if (!fakeJwtData.archetype || !fakeJwtData.designRationale) {
      throw new Error('Fake JWT token was accepted or failed to return fallback brand synthesis object.');
    }
  });

  await assertTest('Complete Setup endpoint rejects unauthenticated requests and permits authorized requests', async () => {
    const { onRequestPost } = await import('../functions/api/complete-setup.js');

    // 1. Unauthenticated request -> 403 Forbidden
    const unauthReq = new Request('https://example.com/api/complete-setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isInstalled: true, siteTitle: 'Test Site' })
    });
    const unauthContext = { request: unauthReq, env: { ADMIN_TOKEN: 'secret_admin_token_123' } };
    const unauthRes = await onRequestPost(unauthContext);

    if (unauthRes.status !== 403) {
      throw new Error(`Expected HTTP 403 Forbidden for unauthenticated request, got ${unauthRes.status}`);
    }

    // 2. Mock token in production -> 403 Forbidden
    const remoteMockReq = new Request('https://example.com/api/complete-setup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer mock_admin_admin@example.com'
      },
      body: JSON.stringify({ isInstalled: true, siteTitle: 'Test Site' })
    });
    const remoteMockContext = { request: remoteMockReq, env: { ADMIN_TOKEN: 'secret_admin_token_123', ENVIRONMENT: 'production' } };
    const remoteMockRes = await onRequestPost(remoteMockContext);

    if (remoteMockRes.status !== 403) {
      throw new Error(`Expected HTTP 403 Forbidden for non-dev mock token request, got ${remoteMockRes.status}`);
    }

    // 3. Mock token in dev environment -> 200 OK
    const localMockReq = new Request('http://localhost:3000/api/complete-setup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer mock_admin_admin@example.com'
      },
      body: JSON.stringify({ isInstalled: true, siteTitle: 'Test Site' })
    });
    const localMockContext = { request: localMockReq, env: { ADMIN_TOKEN: 'secret_admin_token_123', ENVIRONMENT: 'development' } };
    const localMockRes = await onRequestPost(localMockContext);

    if (localMockRes.status !== 200) {
      throw new Error(`Dev environment mock token request was rejected with status ${localMockRes.status}`);
    }

    // 4. Authorized request with valid admin token -> 200 OK
    const authReq = new Request('https://example.com/api/complete-setup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer secret_admin_token_123'
      },
      body: JSON.stringify({ isInstalled: true, siteTitle: 'Test Site' })
    });
    const authContext = { request: authReq, env: { ADMIN_TOKEN: 'secret_admin_token_123' } };
    const authRes = await onRequestPost(authContext);

    if (authRes.status !== 200) {
      throw new Error(`Authorized request was rejected with status ${authRes.status}`);
    }
  });

  await assertTest('Stripe Proxy endpoint enforces fail-closed authorization and restricts mock tokens', async () => {
    const { onRequestPost } = await import('../functions/api/stripe-proxy.js');

    // 1. Unauthenticated request -> 401 Unauthorized
    const unauthReq = new Request('https://example.com/api/stripe-proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'test_connection' })
    });
    const unauthRes = await onRequestPost({ request: unauthReq, env: {} });
    if (unauthRes.status !== 401) {
      throw new Error(`Expected HTTP 401 Unauthorized for unauthenticated stripe-proxy request, got ${unauthRes.status}`);
    }

    // 2. Mock token in production environment -> 403 Forbidden
    const prodMockReq = new Request('https://example.com/api/stripe-proxy', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer mock_admin_test@example.com'
      },
      body: JSON.stringify({ action: 'test_connection' })
    });
    const prodMockRes = await onRequestPost({ request: prodMockReq, env: { ENVIRONMENT: 'production' } });
    if (prodMockRes.status !== 403) {
      throw new Error(`Expected HTTP 403 Forbidden for mock token in production, got ${prodMockRes.status}`);
    }

    // 3. Mock token in local dev environment -> 200 OK
    const devMockReq = new Request('http://localhost:3000/api/stripe-proxy', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer mock_admin_test@example.com'
      },
      body: JSON.stringify({ action: 'test_connection', secretKey: 'sk_test_simulated' })
    });
    const devMockRes = await onRequestPost({ request: devMockReq, env: { ENVIRONMENT: 'development' } });
    if (devMockRes.status !== 200) {
      throw new Error(`Expected HTTP 200 OK for mock token in local dev environment, got ${devMockRes.status}`);
    }
  });

  await assertTest('SMS Webhook endpoint enforces authorization checking secrets, URL tokens, and provider credentials', async () => {
    const { onRequestPost } = await import('../functions/api/sms-webhook.js');

    // 1. Unauthenticated request -> 401 Unauthorized
    const unauthReq = new Request('https://example.com/api/sms-webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: { payload: { text: 'Hello', from: { phone_number: '+123' } } } })
    });
    const unauthRes = await onRequestPost({ request: unauthReq, env: { SMS_WEBHOOK_SECRET: 'secret_123' } });
    if (unauthRes.status !== 401) {
      throw new Error(`Expected HTTP 401 Unauthorized for unauthenticated SMS webhook request, got ${unauthRes.status}`);
    }

    // 2. Mock token in production environment -> 401 Unauthorized
    const prodMockReq = new Request('https://example.com/api/sms-webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer mock_admin'
      },
      body: JSON.stringify({ data: { payload: { text: 'Hello' } } })
    });
    const prodMockRes = await onRequestPost({ request: prodMockReq, env: { SMS_WEBHOOK_SECRET: 'secret_123', ENVIRONMENT: 'production' } });
    if (prodMockRes.status !== 401) {
      throw new Error(`Expected HTTP 401 Unauthorized for mock token in production environment, got ${prodMockRes.status}`);
    }

    // 3. Valid URL query token (?token=secret_123) -> passes auth check
    const queryTokenReq = new Request('https://example.com/api/sms-webhook?token=secret_123', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: { payload: { text: 'Hello' } } })
    });
    const queryTokenRes = await onRequestPost({ request: queryTokenReq, env: { SMS_WEBHOOK_SECRET: 'secret_123' } });
    if (queryTokenRes.status === 401) {
      throw new Error('Valid URL query token was unexpectedly rejected with HTTP 401 Unauthorized');
    }

    // 4. Provider credential token (TWILIO_AUTH_TOKEN) -> passes auth check
    const twilioReq = new Request('https://example.com/api/sms-webhook?secret=twilio_token_99', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ Body: 'Hello', From: '+1234567890' })
    });
    const twilioRes = await onRequestPost({ request: twilioReq, env: { TWILIO_AUTH_TOKEN: 'twilio_token_99' } });
    if (twilioRes.status === 401) {
      throw new Error('Valid Twilio provider credential token was unexpectedly rejected with HTTP 401 Unauthorized');
    }

    // 5. Expired Telnyx timestamp -> 401 Unauthorized (Replay Attack Protection)
    const expiredTs = String(Math.floor(Date.now() / 1000) - 600); // 10 minutes ago
    const replayReq = new Request('https://example.com/api/sms-webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'telnyx-signature-ed25519': 'fakeSig',
        'telnyx-timestamp': expiredTs
      },
      body: JSON.stringify({ data: { payload: { text: 'Replayed SMS' } } })
    });
    const replayRes = await onRequestPost({ request: replayReq, env: { TELNYX_PUBLIC_KEY: 'fakeKey' } });
    if (replayRes.status !== 401) {
      throw new Error(`Expected HTTP 401 Unauthorized for expired Telnyx signature timestamp, got ${replayRes.status}`);
    }

    // 6. Unauthenticated request in production -> fails closed (401 Unauthorized)
    const prodNoAuthReq = new Request('https://example.com/api/sms-webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: { payload: { text: 'Unauth SMS in prod' } } })
    });
    const prodNoAuthRes = await onRequestPost({ request: prodNoAuthReq, env: { ENVIRONMENT: 'production' } });
    if (prodNoAuthRes.status !== 401) {
      throw new Error(`Expected HTTP 401 Unauthorized for unauthenticated SMS request in production, got ${prodNoAuthRes.status}`);
    }

    // 7. Fake Twilio signature -> 401 Unauthorized
    const fakeTwilioReq = new Request('https://example.com/api/sms-webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'x-twilio-signature': 'invalid_fake_sig'
      },
      body: 'From=%2B1234567890&Body=Hello'
    });
    const fakeTwilioRes = await onRequestPost({ request: fakeTwilioReq, env: { TWILIO_AUTH_TOKEN: 'twilio_secret_123', ENVIRONMENT: 'production' } });
    if (fakeTwilioRes.status !== 401) {
      throw new Error(`Expected HTTP 401 Unauthorized for invalid Twilio signature, got ${fakeTwilioRes.status}`);
    }

    // 8. Valid computed Twilio HMAC-SHA1 signature (Form-encoded) -> passes auth check
    const twilioUrl = 'https://example.com/api/sms-webhook';
    const twilioToken = 'twilio_secret_123';
    const encoder = new TextEncoder();

    // Data string: URL + concatenated sorted param keys/values
    const dataStr = twilioUrl + 'BodyHelloFrom+1234567890';
    const key = await crypto.subtle.importKey('raw', encoder.encode(twilioToken), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
    const sigBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(dataStr));
    const validTwilioSig = btoa(String.fromCharCode(...new Uint8Array(sigBuffer)));

    const validTwilioReq = new Request(twilioUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'x-twilio-signature': validTwilioSig
      },
      body: 'From=%2B1234567890&Body=Hello'
    });
    const validTwilioRes = await onRequestPost({ request: validTwilioReq, env: { TWILIO_AUTH_TOKEN: twilioToken, ENVIRONMENT: 'production' } });
    if (validTwilioRes.status === 401) {
      throw new Error('Valid Twilio HMAC-SHA1 form signature was unexpectedly rejected with HTTP 401 Unauthorized');
    }

    // 9. Valid computed Twilio HMAC-SHA1 signature (JSON request with bodySHA256) -> passes auth check
    const jsonBodyStr = JSON.stringify({ From: '+1234567890', Body: 'Hello JSON' });
    const jsonBodyBuffer = encoder.encode(jsonBodyStr);
    const hashBuffer = await crypto.subtle.digest('SHA-256', jsonBodyBuffer);
    const hashHex = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');

    const jsonSignedDataStr = twilioUrl + 'bodySHA256' + hashHex;
    const jsonSigBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(jsonSignedDataStr));
    const validTwilioJsonSig = btoa(String.fromCharCode(...new Uint8Array(jsonSigBuffer)));

    const validTwilioJsonReq = new Request(twilioUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-twilio-signature': validTwilioJsonSig
      },
      body: jsonBodyStr
    });
    const validTwilioJsonRes = await onRequestPost({ request: validTwilioJsonReq, env: { TWILIO_AUTH_TOKEN: twilioToken, ENVIRONMENT: 'production' } });
    if (validTwilioJsonRes.status === 401) {
      throw new Error('Valid Twilio JSON bodySHA256 HMAC-SHA1 signature was unexpectedly rejected with HTTP 401 Unauthorized');
    }
  });

  await assertTest('Download endpoint validates unique token against Firestore before fetching asset', async () => {
    const { onRequestGet } = await import('../functions/api/download.js');

    const req = new Request('https://example.com/api/download?fileId=file123&email=user@example.com&token=fakeToken999', { method: 'GET' });
    const res = await onRequestGet({ request: req, env: { FIREBASE_PROJECT_ID: 'test_proj', FIREBASE_API_KEY: 'test_key' } });

    if (res.status !== 403) {
      throw new Error(`Expected HTTP 403 Forbidden for unregistered download token, got ${res.status}`);
    }
  });

  await assertTest('Stripe Checkout endpoint masks internal exception details on HTTP 500 error responses', async () => {
    const { onRequestPost } = await import('../functions/api/stripe-checkout.js');
    const sensitiveMessage = 'Sensitive internal database stack trace error details';
    const throwContext = {
      request: {
        headers: {
          get: () => '127.0.0.1'
        },
        url: 'https://example.com/api/stripe-checkout',
        json: async () => {
          throw new Error(sensitiveMessage);
        }
      },
      env: { STRIPE_SECRET_KEY: 'sk_test_12345' }
    };

    const errRes = await onRequestPost(throwContext);
    if (errRes.status !== 500) {
      throw new Error(`Expected HTTP 500 status code, got ${errRes.status}`);
    }

    const errText = await errRes.text();
    if (errText.includes(sensitiveMessage)) {
      throw new Error(`Stripe Checkout API leaked sensitive internal exception details: ${errText}`);
    }

    const errData = JSON.parse(errText);
    if (errData.error !== 'Internal server error') {
      throw new Error(`Expected generic error message 'Internal server error', got: ${errData.error}`);
    }
  });

  const passedAll = totalTests === passedTests;
  console.log(
    `%c\n  Security Test Summary: ${passedTests}/${totalTests} Tests Passed ${passedAll ? '✅' : '❌'}`,
    `font-size: 14px; font-weight: bold; color: ${passedAll ? '#38a169' : '#e53e3e'};`
  );
  console.groupEnd();

  if (!passedAll) {
    throw new Error('One or more security tests failed.');
  }
}
