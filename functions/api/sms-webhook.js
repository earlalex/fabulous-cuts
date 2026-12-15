// functions/api/sms-webhook.js

export function escapeXml(str) {
  if (typeof str !== 'string') return str == null ? '' : String(str);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Verify Telnyx Webhook Ed25519 signature using Web Crypto API
 */
async function verifyTelnyxEd25519Signature(publicKeyB64, signatureB64, timestamp, rawBody) {
  try {
    const pemOrB64 = publicKeyB64.replace(/-----BEGIN PUBLIC KEY-----/, '').replace(/-----END PUBLIC KEY-----/, '').replace(/\s/g, '');
    const pubKeyBytes = Uint8Array.from(atob(pemOrB64), c => c.charCodeAt(0));

    let key = null;
    try {
      key = await crypto.subtle.importKey('spki', pubKeyBytes, { name: 'Ed25519' }, false, ['verify']);
    } catch (e) {
      try {
        key = await crypto.subtle.importKey('raw', pubKeyBytes, { name: 'Ed25519' }, false, ['verify']);
      } catch (err) {
        return false;
      }
    }

    const sigBytes = Uint8Array.from(atob(signatureB64), c => c.charCodeAt(0));
    const dataBytes1 = new TextEncoder().encode(`${timestamp}|${rawBody}`);
    if (await crypto.subtle.verify('Ed25519', key, sigBytes, dataBytes1)) return true;

    const dataBytes2 = new TextEncoder().encode(`${timestamp}.${rawBody}`);
    return await crypto.subtle.verify('Ed25519', key, sigBytes, dataBytes2);
  } catch (err) {
    return false;
  }
}

/**
 * Verify Twilio Webhook HMAC-SHA1 signature using Web Crypto API
 */
async function verifyTwilioSignature(authToken, signatureB64, urlStr, paramsObj, rawBody) {
  try {
    if (!authToken || !signatureB64 || !urlStr) return false;

    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(authToken),
      { name: 'HMAC', hash: 'SHA-1' },
      false,
      ['sign']
    );

    // 1. Form-encoded request signature check (URL + sorted param key/value pairs)
    const keys = Object.keys(paramsObj || {}).sort();
    let dataStr1 = urlStr;
    for (const k of keys) {
      dataStr1 += k + paramsObj[k];
    }
    const sigBuffer1 = await crypto.subtle.sign('HMAC', key, encoder.encode(dataStr1));
    const computedB64_1 = btoa(String.fromCharCode(...new Uint8Array(sigBuffer1)));
    if (computedB64_1 === signatureB64) return true;

    // 2. Twilio JSON request signature check (URL + "bodySHA256" + SHA256_HEX(rawBody))
    if (rawBody && typeof rawBody === 'string') {
      const rawBuffer = encoder.encode(rawBody);
      const hashBuffer = await crypto.subtle.digest("SHA-256", rawBuffer);
      const hashHex = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');

      let dataStr2 = urlStr;
      if (!dataStr2.includes('bodySHA256')) {
        dataStr2 += 'bodySHA256' + hashHex;
      }
      const sigBuffer2 = await crypto.subtle.sign('HMAC', key, encoder.encode(dataStr2));
      const computedB64_2 = btoa(String.fromCharCode(...new Uint8Array(sigBuffer2)));
      if (computedB64_2 === signatureB64) return true;
    }

    return false;
  } catch (err) {
    console.error('[Twilio Signature Verification Error]:', err);
    return false;
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;

  // Security: Authorization guard supporting secret tokens, URL query parameters, and Telnyx/Twilio provider signatures
  const isDev = env?.ENVIRONMENT === 'development';
  const url = new URL(request.url);
  const authHeader = request.headers.get("Authorization") || request.headers.get("X-Admin-Token") || request.headers.get("X-Webhook-Secret") || "";
  const token = authHeader.replace(/^Bearer\s+/i, '').trim() || url.searchParams.get('token') || url.searchParams.get('secret') || "";

  const expectedSecrets = [
    env?.SMS_WEBHOOK_SECRET,
    env?.ADMIN_TOKEN,
    env?.ADMIN_API_KEY,
    env?.FOUNDATION_ADMIN_KEY,
    env?.TELNYX_API_KEY,
    env?.TELNYX_WEBHOOK_SECRET,
    env?.TWILIO_AUTH_TOKEN
  ].filter(Boolean);

  let isAuthorized = false;
  if (expectedSecrets.length > 0 && token && expectedSecrets.includes(token)) {
    isAuthorized = true;
  } else if (isDev && ['mock_admin', 'mock_editor', 'mock_telnyx', 'mock_twilio'].includes(token)) {
    isAuthorized = true;
  }

  // Check provider-native Telnyx Ed25519 cryptographic signature if headers are provided
  const telnyxSig = request.headers.get("telnyx-signature-ed25519") || request.headers.get("x-telnyx-signature") || "";
  const telnyxTs = request.headers.get("telnyx-timestamp") || request.headers.get("x-telnyx-timestamp") || "";
  let telnyxPublicKey = env?.TELNYX_PUBLIC_KEY || "";

  if (!isAuthorized && telnyxSig && telnyxTs) {
    // Timestamp Freshness Enforcement (Replay Attack Defense within 300s window)
    const nowSec = Math.floor(Date.now() / 1000);
    const tsSec = parseInt(telnyxTs, 10);
    if (isNaN(tsSec) || Math.abs(nowSec - tsSec) > 300) {
      console.warn(`[SMS Webhook]: Expired Telnyx signature timestamp (${tsSec} vs current ${nowSec}). Rejecting potential replay attack.`);
      return new Response(JSON.stringify({ error: "Unauthorized Telnyx Webhook: Signature timestamp expired (Replay Attack Defense)" }), {
        status: 401,
        headers: { "Content-Type": "application/json" }
      });
    }

    // Dynamic Telnyx Public Key fetch via TELNYX_API_KEY if unconfigured
    if (!telnyxPublicKey && env?.TELNYX_API_KEY) {
      try {
        const pkRes = await fetch('https://api.telnyx.com/v2/public_key', {
          headers: { 'Authorization': `Bearer ${env.TELNYX_API_KEY}` }
        });
        if (pkRes.ok) {
          const pkData = await pkRes.json();
          telnyxPublicKey = pkData.data || pkData.public_key || (typeof pkData === 'string' ? pkData : '');
        }
      } catch (pkErr) {
        console.warn('[SMS Webhook]: Failed to fetch public key via TELNYX_API_KEY:', pkErr);
      }
    }

    if (telnyxPublicKey) {
      const clonedReq = request.clone();
      const rawBody = await clonedReq.text();
      isAuthorized = await verifyTelnyxEd25519Signature(telnyxPublicKey, telnyxSig, telnyxTs, rawBody);
    }
  }

  // Check provider-native Twilio HMAC-SHA1 signature header if present
  const twilioSig = request.headers.get("x-twilio-signature") || request.headers.get("twilio-signature") || "";
  if (!isAuthorized && twilioSig && env?.TWILIO_AUTH_TOKEN) {
    const clonedReq = request.clone();
    const rawBody = await clonedReq.text();
    const contentType = request.headers.get("content-type") || "";

    const paramsObj = {};
    if (contentType.includes("application/x-www-form-urlencoded")) {
      const searchParams = new URLSearchParams(rawBody);
      for (const [k, v] of searchParams.entries()) {
        paramsObj[k] = v;
      }
    } else if (contentType.includes("application/json")) {
      try {
        const jsonBody = JSON.parse(rawBody);
        for (const [k, v] of Object.entries(jsonBody)) {
          paramsObj[k] = String(v);
        }
      } catch (e) {}
    }

    isAuthorized = await verifyTwilioSignature(env.TWILIO_AUTH_TOKEN, twilioSig, request.url, paramsObj, rawBody);
  }

  // Fallback strictly for local development environments when no secrets are bound
  if (!isAuthorized && isDev && expectedSecrets.length === 0 && !env?.TELNYX_PUBLIC_KEY && !env?.TELNYX_API_KEY && !env?.TWILIO_AUTH_TOKEN) {
    isAuthorized = true;
  }

  if (!isAuthorized) {
    return new Response(JSON.stringify({ error: "Unauthorized: Missing or invalid webhook authorization secret" }), {
      status: 401,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    let fromNumber = "";
    let userMsg = "";
    let provider = "unknown";

    // 1. Parse incoming payload safely. Supports Telnyx Messaging and Twilio Webhooks format.
    const contentType = context.request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = await context.request.json();
      // Telnyx Messaging v2 format
      if (body.data && body.data.payload) {
        provider = "telnyx";
        fromNumber = body.data.payload.from?.phone_number || "";
        userMsg = body.data.payload.text || "";
      } else {
        // Generic json payload / Twilio optional JSON body
        provider = "twilio-json";
        fromNumber = body.From || body.from || "";
        userMsg = body.Body || body.message || "";
      }
    } else {
      // Form url-encoded (Standard Twilio Webhook default format)
      provider = "twilio-form";
      const text = await context.request.text();
      const params = new URLSearchParams(text);
      fromNumber = params.get("From") || "";
      userMsg = params.get("Body") || "";
    }

    if (!userMsg) {
      console.error('[SMS Webhook]: No user message found in payload');
      return new Response(JSON.stringify({ error: "No user message found in incoming SMS payload." }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    // 2. Resolve Credentials (prioritize environment secrets, or fallback to default values)
    // Unified Environment Variable Law: strictly read GEMINI_API_KEY and OPENAI_API_KEY
    const geminiKey = context.env.GEMINI_API_KEY;
    const openAiKey = context.env.OPENAI_API_KEY;
    const preferredProvider = context.env.PREFERRED_PROVIDER || (geminiKey ? "gemini" : "openai");

    if (!geminiKey && !openAiKey) {
      console.error('[SMS Webhook]: No AI credentials configured');
      return new Response("Missing API key environment bindings (GEMINI_API_KEY or OPENAI_API_KEY).", { status: 500 });
    }

    let replyText = "Thanks for your message.";
    const smsSystemPrompt = "You are a customer helper replying via SMS. Keep replies very brief, friendly and helpful, strictly within 160 characters.";

    // --- Helper function to query Google Gemini ---
    const queryGemini = async (key) => {
      const modelName = context.env.GEMINI_SMS_MODEL || "gemini-3.5-flash-lite"; // Preferred flash-lite for SMS latency
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${key}`;

      const response = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [{ text: userMsg }]
          }],
          systemInstruction: {
            parts: [{ text: smsSystemPrompt }]
          }
        })
      });

      if (!response.ok) {
        console.warn('[SMS Webhook]: Primary Gemini model failed, trying fallback');
        // Fallback to gemini-3.5-flash-lite explicitly
        const fallbackUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${key}`;
        const fallbackRes = await fetch(fallbackUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{
              role: "user",
              parts: [{ text: userMsg }]
            }],
            systemInstruction: {
              parts: [{ text: smsSystemPrompt }]
            }
          })
        });

        if (fallbackRes.ok) {
          const data = await fallbackRes.json();
          return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
        }
        const errorText = await response.text();
        console.error('[SMS Webhook]: Gemini fallback also failed:', errorText);
        throw new Error(errorText);
      }

      const data = await response.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    };

    // --- Helper function to query OpenAI ---
    const queryOpenAI = async (key) => {
      const openAiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${key}`
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: smsSystemPrompt },
            { role: "user", content: userMsg }
          ],
          temperature: 0.7
        })
      });

      if (!openAiResponse.ok) {
        const errorText = await openAiResponse.text();
        console.error('[SMS Webhook]: OpenAI API call failed:', errorText);
        throw new Error(errorText);
      }

      const aiData = await openAiResponse.json();
      return aiData.choices?.[0]?.message?.content || "";
    };

    // 3. Dispatch queries based on preferences
    if (preferredProvider === "gemini" && geminiKey) {
      try {
        replyText = await queryGemini(geminiKey);
      } catch (geminiErr) {
        console.error('[SMS Webhook]: Primary Gemini call failed, trying OpenAI fallback:', geminiErr);
        if (openAiKey) {
          try {
            replyText = await queryOpenAI(openAiKey);
          } catch (err) {
            console.error('[SMS Webhook]: OpenAI fallback also failed:', err);
          }
        }
      }
    } else if (openAiKey) {
      try {
        replyText = await queryOpenAI(openAiKey);
      } catch (openaiErr) {
        console.error('[SMS Webhook]: Primary OpenAI call failed, trying Gemini fallback:', openaiErr);
        if (geminiKey) {
          try {
            replyText = await queryGemini(geminiKey);
          } catch (err) {
            console.error('[SMS Webhook]: Gemini fallback also failed:', err);
          }
        }
      }
    } else if (geminiKey) {
      try {
        replyText = await queryGemini(geminiKey);
      } catch (err) {
        console.error('[SMS Webhook]: Gemini call failed:', err);
      }
    }

    // 4. Dispatch SMS response back
    const telnyxKey = context.env.TELNYX_API_KEY;
    const telnyxFrom = context.env.TELNYX_PHONE_NUMBER;

    const twilioSid = context.env.TWILIO_ACCOUNT_SID;
    const twilioAuthUser = context.env.TWILIO_API_KEY_SID || twilioSid;
    const twilioAuthPass = context.env.TWILIO_API_KEY_SECRET || context.env.TWILIO_AUTH_TOKEN;
    const twilioFrom = context.env.TWILIO_PHONE_NUMBER;

    if (telnyxKey && telnyxFrom && provider === "telnyx") {
      // Send Telnyx Messaging reply back
      await fetch("https://api.telnyx.com/v2/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${telnyxKey}`
        },
        body: JSON.stringify({
          from: telnyxFrom,
          to: fromNumber,
          text: replyText
        })
      });
    } else if (twilioSid && twilioAuthUser && twilioAuthPass && twilioFrom) {
      // Send Twilio Messaging reply back (supports both Standard API Keys SK... and Account Auth Token)
      const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`;
      const basicAuth = btoa(`${twilioAuthUser}:${twilioAuthPass}`);

      const bodyParams = new URLSearchParams();
      bodyParams.set("From", twilioFrom);
      bodyParams.set("To", fromNumber);
      bodyParams.set("Body", replyText);

      await fetch(twilioUrl, {
        method: "POST",
        headers: {
          "Authorization": `Basic ${basicAuth}`,
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: bodyParams
      });
    }

    // 5. Perform Google Workspace Integrations dynamically using context helper credentials
    // Unified Environment Variable Law: strictly read GOOGLE_SERVICE_ACCOUNT_TOKEN
    const serviceToken = context.env.GOOGLE_SERVICE_ACCOUNT_TOKEN;
    if (serviceToken) {
      try {
        const { uploadCommunicationLogToDrive, syncGoogleContactCommunication, sendCommunicationSummaryEmail } = await import('../../utils/backend-google-serverless.js');

        // Create Transcript Markdown
        const siteName = "Foundation Framework";
        const fileName = `sms_log_${fromNumber.replace(/[+]/g, '') || 'unknown'}_${Date.now()}.md`;
        const mdTranscript = `## SMS Communication Thread\n\n- **From**: ${fromNumber}\n- **Date**: ${new Date().toLocaleString()}\n\n### Transcript:\n- **User**: ${userMsg}\n- **AI**: ${replyText}`;

        // Save Transcript to Google Drive
        await uploadCommunicationLogToDrive(serviceToken, siteName, fileName, mdTranscript);

        // Record interaction under Google Contacts
        await syncGoogleContactCommunication({
          phone: fromNumber,
          name: `SMS User (${fromNumber})`,
          type: "sms",
          timestamp: new Date().toISOString(),
          token: serviceToken
        });

        // Get Summary
        let summaryText = "SMS support conversation thread completed.";
        try {
          if (geminiKey) {
            const summaryResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiKey}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{
                  role: "user",
                  parts: [{ text: `Summarize this 1-turn interaction in exactly 1 brief sentence:\nUser said: ${userMsg}\nAI answered: ${replyText}` }]
                }]
              })
            });
            if (summaryResponse.ok) {
              const summaryData = await summaryResponse.json();
              summaryText = summaryData.candidates?.[0]?.content?.parts?.[0]?.text || summaryText;
            }
          } else if (openAiKey) {
            const summaryResponse = await fetch("https://api.openai.com/v1/chat/completions", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${openAiKey}`
              },
              body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [
                  { role: "system", content: "Summarize this 1-turn interaction in exactly 1 brief sentence." },
                  { role: "user", content: `User said: ${userMsg}\nAI answered: ${replyText}` }
                ]
              })
            });
            if (summaryResponse.ok) {
              const summaryData = await summaryResponse.json();
              summaryText = summaryData.choices?.[0]?.message?.content || summaryText;
            }
          }
        } catch (e) {}

        // Email summary dispatch via Gmail
        const adminEmail = context.env.ADMIN_EMAIL || "admin@foundation.dev";
        await sendCommunicationSummaryEmail({
          toEmail: adminEmail,
          summary: summaryText,
          duration: "1 Message exchange",
          query: userMsg,
          response: replyText,
          token: serviceToken
        });

      } catch (wsErr) {
        console.error('[SMS Webhook]: Google Workspace background logging failed:', wsErr);
      }
    }

    // 6. Return XML or JSON success depending on provider
    if (provider.startsWith("twilio")) {
      const twiml = `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${escapeXml(replyText)}</Message></Response>`;
      return new Response(twiml, {
        status: 200,
        headers: { "Content-Type": "text/xml; charset=utf-8" }
      });
    }

    return new Response(JSON.stringify({ success: true, replyText }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });

  } catch (err) {
    console.error('[SMS Webhook]: Unhandled error:', err);
    return new Response(JSON.stringify({ error: err.message || 'Internal server error' }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
