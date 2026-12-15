// functions/api/chat-bot.js
import { verifyAdminRequest } from '../../utils/backend-auth.js';

// Simple Edge-friendly In-Memory Rate Limiter with bounded pruning to defend against Denial-of-Wallet attacks
const ipCache = new Map();
const WINDOW_MS = 60 * 1000; // 1 minute
const PUBLIC_MAX_LIMIT = 10; // 10 requests/min for unauthenticated visitors
const ADMIN_MAX_LIMIT = 30;  // 30 requests/min for verified staff
const MAX_MESSAGE_CHARS = 2000;
const MAX_HISTORY_ITEMS = 12;
const MAX_HISTORY_ITEM_CHARS = 1000;

function checkRateLimit(ip, limit = PUBLIC_MAX_LIMIT) {
  const now = Date.now();
  if (ipCache.size > 500) {
    for (const [k, stamps] of ipCache.entries()) {
      const fresh = stamps.filter(t => now - t < WINDOW_MS);
      if (fresh.length === 0) ipCache.delete(k);
      else ipCache.set(k, fresh);
    }
    if (ipCache.size > 1000) ipCache.clear();
  }
  const timestamps = ipCache.get(ip) || [];
  const validTimestamps = timestamps.filter(t => now - t < WINDOW_MS);
  if (validTimestamps.length >= limit) {
    return false;
  }
  validTimestamps.push(now);
  ipCache.set(ip, validTimestamps);
  return true;
}

export async function onRequestPost(context) {
  try {
    const ip = context.request.headers.get("CF-Connecting-IP") || "127.0.0.1";
    const adminAuth = await verifyAdminRequest(context.request, context.env, { allowEditor: true, allowDevLocalhost: true });
    const rateLimit = adminAuth.authorized ? ADMIN_MAX_LIMIT : PUBLIC_MAX_LIMIT;

    if (!checkRateLimit(ip, rateLimit)) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a minute." }), {
        status: 429,
        headers: { "Content-Type": "application/json", "Retry-After": "60" }
      });
    }

    const payload = await context.request.json();
    const { message, history = [], isAdmin = false, aiConfig = {} } = payload || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      return new Response(JSON.stringify({ error: "Missing message field" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    if (message.length > MAX_MESSAGE_CHARS) {
      return new Response(JSON.stringify({ error: `Message exceeds ${MAX_MESSAGE_CHARS} character limit.` }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const sanitizedHistory = Array.isArray(history)
      ? history.slice(-MAX_HISTORY_ITEMS).map((msg) => ({
          sender: msg?.sender === 'user' ? 'user' : 'model',
          message: String(msg?.message || '').slice(0, MAX_HISTORY_ITEM_CHARS)
        })).filter((m) => m.message.length > 0)
      : [];

    // 1. Resolve Credentials (only allow client override keys for verified staff; prevents open AI proxy abuse)
    const allowClientOverride = adminAuth.authorized;
    const hasWorkersAi = !!(context.env?.AI && typeof context.env.AI.run === 'function');
    const geminiKey = (allowClientOverride && aiConfig?.geminiApiKey) || context.env.GEMINI_API_KEY;
    const openAiKey = (allowClientOverride && aiConfig?.openaiApiKey) || context.env.OPENAI_API_KEY;

    if (!hasWorkersAi && !geminiKey && !openAiKey) {
      console.error('[Chatbot API]: No AI credentials configured');
      return new Response(JSON.stringify({ error: "No AI API credentials (Workers AI, GEMINI_API_KEY, or OPENAI_API_KEY) configured." }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }

    // 2. Resolve Preferred Provider (prefer Cloudflare Workers AI on-edge for sub-second chat unless overridden)
    const explicitProvider = (allowClientOverride && aiConfig?.preferredProvider) || context.env.PREFERRED_PROVIDER || "";
    const preferredProvider = explicitProvider || (hasWorkersAi ? "cloudflare" : (geminiKey ? "gemini" : "openai"));

    // 3. Resolve system prompt persona & token budget strictly from VERIFIED admin auth
    const isVerifiedAdminMode = !!(isAdmin && adminAuth.authorized);
    const maxOutputTokens = isVerifiedAdminMode ? 2048 : 1024;
    const systemPrompt = isVerifiedAdminMode
      ? "You are an agile, concise AI co-pilot for the Foundation framework Admin Command Center. Assist the administrator with copywriting, coding, operations, database queries, site troubleshooting, and business strategy. Be direct and practical."
      : "You are a helpful, concise customer support agent for the Foundation website. Guide visitors on our products, services, events, publications, and answer support inquiries clearly in a few sentences unless asked for detail.";

    const wantsStream =
      payload?.stream === true ||
      (context.request.headers.get("Accept") || "").includes("text/event-stream");

    // Deduplicate trailing history message if client already appended the active user message
    const trimmedMessage = message.trim();
    const historyForModel = [...sanitizedHistory];
    if (
      historyForModel.length > 0 &&
      historyForModel[historyForModel.length - 1].sender === 'user' &&
      historyForModel[historyForModel.length - 1].message.trim() === trimmedMessage
    ) {
      historyForModel.pop();
    }

    const buildGeminiRequestBody = (modelName) => {
      const contents = [
        ...historyForModel.map(msg => ({
          role: msg.sender === 'user' ? 'user' : 'model',
          parts: [{ text: msg.message }]
        })),
        {
          role: "user",
          parts: [{ text: trimmedMessage }]
        }
      ];

      // Keep chat snappy: gemini-3.5-flash-lite & gemini-3.6-flash support MINIMAL thinking;
      // gemini-3.8-flash supports LOW as its fastest level.
      const supportsMinimal = /flash-lite|3\.6-flash|3\.5-flash|3-flash/i.test(modelName);
      const isGemini3OrNewer = /gemini-(?:3|4)/i.test(modelName);
      const generationConfig = {
        maxOutputTokens,
        temperature: 0.7
      };
      if (isGemini3OrNewer) {
        generationConfig.thinkingConfig = {
          thinkingLevel: supportsMinimal ? "MINIMAL" : "LOW"
        };
      }

      return {
        contents,
        generationConfig,
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        }
      };
    };

    const getGeminiCandidateModels = () => {
      const configured = context.env.GEMINI_CHAT_MODEL || context.env.GEMINI_MODEL;
      const list = configured
        ? [configured, "gemini-3.5-flash-lite", "gemini-3.6-flash"]
        : ["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.8-flash"];
      return [...new Set(list.filter(Boolean))];
    };

    const getWorkersAiCandidateModels = () => {
      const configured = context.env.CF_AI_CHAT_MODEL;
      const defaultModel = isVerifiedAdminMode
        ? "@cf/meta/llama-3.1-8b-instruct-fast"
        : "@cf/meta/llama-3.1-8b-instruct-fast";
      return [...new Set([configured, defaultModel, "@cf/meta/llama-3.1-8b-instruct"].filter(Boolean))];
    };

    const buildChatMessages = () => [
      { role: "system", content: systemPrompt },
      ...historyForModel.map(msg => ({ role: msg.sender === "user" ? "user" : "assistant", content: msg.message })),
      { role: "user", content: trimmedMessage }
    ];

    // --- Helper: Streaming SSE response from Cloudflare Workers AI (Sub-second Edge GPU inference) ---
    const streamWorkersAi = async () => {
      let lastError = "Workers AI streaming failed";
      const messages = buildChatMessages();

      for (const modelName of getWorkersAiCandidateModels()) {
        try {
          const cfStream = await context.env.AI.run(modelName, {
            messages,
            max_tokens: maxOutputTokens,
            temperature: 0.7,
            stream: true
          });

          if (!cfStream || typeof cfStream.pipeThrough !== "function") {
            const text = cfStream?.response || cfStream?.choices?.[0]?.message?.content || "";
            if (text) {
              const body = `data: ${JSON.stringify({ delta: text })}\n\ndata: ${JSON.stringify({ done: true, model: modelName })}\n\n`;
              return new Response(body, {
                status: 200,
                headers: {
                  "Content-Type": "text/event-stream; charset=utf-8",
                  "Cache-Control": "no-cache, no-transform",
                  "X-Chat-Model": modelName
                }
              });
            }
            continue;
          }

          const encoder = new TextEncoder();
          const decoder = new TextDecoder();
          let buffer = "";

          const transform = new TransformStream({
            transform(chunk, controller) {
              buffer += decoder.decode(chunk, { stream: true });
              const lines = buffer.split(/\r?\n/);
              buffer = lines.pop() || "";
              for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed.startsWith("data:")) continue;
                const jsonStr = trimmed.slice(5).trim();
                if (!jsonStr || jsonStr === "[DONE]") continue;
                try {
                  const parsed = JSON.parse(jsonStr);
                  const delta =
                    (typeof parsed?.response === "string" && parsed.response) ||
                    (typeof parsed?.choices?.[0]?.delta?.content === "string" && parsed.choices[0].delta.content) ||
                    "";
                  if (delta) {
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`));
                  }
                } catch {
                  // Ignore partial SSE frames
                }
              }
            },
            flush(controller) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true, model: modelName })}\n\n`));
            }
          });

          return new Response(cfStream.pipeThrough(transform), {
            status: 200,
            headers: {
              "Content-Type": "text/event-stream; charset=utf-8",
              "Cache-Control": "no-cache, no-transform",
              "X-Chat-Model": modelName
            }
          });
        } catch (err) {
          lastError = err?.message || String(err);
          console.warn(`[Chatbot API]: Workers AI model ${modelName} failed:`, lastError);
        }
      }
      throw new Error(lastError);
    };

    // --- Helper: Non-streaming JSON response from Cloudflare Workers AI ---
    const queryWorkersAi = async () => {
      let lastError = "Workers AI request failed";
      const messages = buildChatMessages();
      for (const modelName of getWorkersAiCandidateModels()) {
        try {
          const result = await context.env.AI.run(modelName, {
            messages,
            max_tokens: maxOutputTokens,
            temperature: 0.7,
            stream: false
          });
          const text = result?.response || result?.choices?.[0]?.message?.content || "";
          if (typeof text === "string" && text.trim()) {
            return { reply: text, model: modelName };
          }
        } catch (err) {
          lastError = err?.message || String(err);
          console.warn(`[Chatbot API]: Workers AI model ${modelName} failed:`, lastError);
        }
      }
      throw new Error(lastError);
    };

    // --- Helper: Streaming SSE response from Google Gemini ---
    const streamGemini = async (key) => {
      let lastError = "Gemini streaming failed";
      for (const modelName of getGeminiCandidateModels()) {
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(key)}`;
        const upstream = await fetch(geminiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildGeminiRequestBody(modelName))
        });

        if (!upstream.ok || !upstream.body) {
          lastError = await upstream.text().catch(() => `HTTP ${upstream.status}`);
          console.warn(`[Chatbot API]: Stream model ${modelName} failed (${upstream.status}), trying next...`);
          continue;
        }

        const encoder = new TextEncoder();
        const decoder = new TextDecoder();
        let buffer = "";

        const transform = new TransformStream({
          transform(chunk, controller) {
            buffer += decoder.decode(chunk, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() || "";
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data:")) continue;
              const jsonStr = trimmed.slice(5).trim();
              if (!jsonStr || jsonStr === "[DONE]") continue;
              try {
                const parsed = JSON.parse(jsonStr);
                const parts = parsed?.candidates?.[0]?.content?.parts || [];
                for (const part of parts) {
                  if (part?.thought) continue;
                  if (typeof part?.text === "string" && part.text.length > 0) {
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta: part.text })}\n\n`));
                  }
                }
              } catch {
                // Ignore partial/malformed SSE frames
              }
            }
          },
          flush(controller) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true, model: modelName })}\n\n`));
          }
        });

        return new Response(upstream.body.pipeThrough(transform), {
          status: 200,
          headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            "X-Chat-Model": modelName
          }
        });
      }
      throw new Error(lastError);
    };

    // --- Helper: Streaming SSE response from OpenAI ---
    const streamOpenAI = async (key) => {
      const messages = [
        { role: "system", content: systemPrompt },
        ...historyForModel.map(msg => ({ role: msg.sender === "user" ? "user" : "assistant", content: msg.message })),
        { role: "user", content: trimmedMessage }
      ];

      const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${key}`
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages,
          max_tokens: maxOutputTokens,
          temperature: 0.7,
          stream: true
        })
      });

      if (!upstream.ok || !upstream.body) {
        throw new Error(await upstream.text().catch(() => `HTTP ${upstream.status}`));
      }

      const encoder = new TextEncoder();
      const decoder = new TextDecoder();
      let buffer = "";

      const transform = new TransformStream({
        transform(chunk, controller) {
          buffer += decoder.decode(chunk, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const jsonStr = trimmed.slice(5).trim();
            if (!jsonStr || jsonStr === "[DONE]") continue;
            try {
              const parsed = JSON.parse(jsonStr);
              const delta = parsed?.choices?.[0]?.delta?.content;
              if (typeof delta === "string" && delta.length > 0) {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`));
              }
            } catch {
              // Ignore partial frames
            }
          }
        },
        flush(controller) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true, model: "gpt-4o-mini" })}\n\n`));
        }
      });

      return new Response(upstream.body.pipeThrough(transform), {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          "X-Chat-Model": "gpt-4o-mini"
        }
      });
    };

    // --- Helper function to query Google Gemini (non-streaming JSON) ---
    const queryGemini = async (key) => {
      let lastError = "Gemini request failed";
      for (const modelName of getGeminiCandidateModels()) {
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(key)}`;
        const response = await fetch(geminiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildGeminiRequestBody(modelName)),
          signal: AbortSignal.timeout(15000)
        });

        if (response.ok) {
          const data = await response.json();
          const parts = data.candidates?.[0]?.content?.parts || [];
          const text = parts.filter((p) => !p?.thought && typeof p?.text === "string").map((p) => p.text).join("");
          return text || "";
        }

        lastError = await response.text().catch(() => `HTTP ${response.status}`);
        console.warn(`[Chatbot API]: Gemini model ${modelName} failed (${response.status}), trying fallback...`);
      }

      console.error('[Chatbot API]: All Gemini candidate models failed:', lastError);
      throw new Error(lastError);
    };

    // --- Helper function to query OpenAI ---
    const queryOpenAI = async (key) => {
      const messages = [
        { role: "system", content: systemPrompt },
        ...historyForModel.map(msg => ({ role: msg.sender === "user" ? "user" : "assistant", content: msg.message })),
        { role: "user", content: trimmedMessage }
      ];

      const openAiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${key}`
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages,
          max_tokens: maxOutputTokens,
          temperature: 0.7
        }),
        signal: AbortSignal.timeout(15000)
      });

      if (!openAiResponse.ok) {
        const errorText = await openAiResponse.text();
        console.error('[Chatbot API]: OpenAI API call failed:', errorText);
        throw new Error(errorText);
      }

      const aiData = await openAiResponse.json();
      return aiData.choices?.[0]?.message?.content || "";
    };

    if (wantsStream) {
      if (hasWorkersAi && (preferredProvider === "cloudflare" || (!explicitProvider))) {
        try {
          return await streamWorkersAi();
        } catch (cfErr) {
          console.warn("[Chatbot API]: Workers AI stream failed, falling back to Gemini/OpenAI:", cfErr.message);
        }
      }
      if (preferredProvider === "gemini" && geminiKey) {
        try {
          return await streamGemini(geminiKey);
        } catch (geminiErr) {
          console.warn("[Chatbot API]: Gemini stream failed, trying fallback:", geminiErr.message);
          if (hasWorkersAi) return await streamWorkersAi();
          if (openAiKey) return await streamOpenAI(openAiKey);
          return new Response(JSON.stringify({ error: `Gemini failed: ${geminiErr.message}` }), {
            status: 500,
            headers: { "Content-Type": "application/json" }
          });
        }
      } else if (openAiKey) {
        try {
          return await streamOpenAI(openAiKey);
        } catch (openaiErr) {
          console.warn("[Chatbot API]: OpenAI stream failed, trying fallback:", openaiErr.message);
          if (hasWorkersAi) return await streamWorkersAi();
          if (geminiKey) return await streamGemini(geminiKey);
          return new Response(JSON.stringify({ error: `OpenAI failed: ${openaiErr.message}` }), {
            status: 500,
            headers: { "Content-Type": "application/json" }
          });
        }
      } else if (geminiKey) {
        return await streamGemini(geminiKey);
      } else if (hasWorkersAi) {
        return await streamWorkersAi();
      }
    }

    let reply = "";
    let usedModel = "";

    if (hasWorkersAi && (preferredProvider === "cloudflare" || !explicitProvider)) {
      try {
        const res = await queryWorkersAi();
        reply = res.reply;
        usedModel = res.model;
      } catch (cfErr) {
        console.warn("[Chatbot API]: Workers AI call failed, falling back to Gemini/OpenAI:", cfErr.message);
      }
    }

    if (!reply && preferredProvider === "gemini" && geminiKey) {
      try {
        reply = await queryGemini(geminiKey);
      } catch (geminiErr) {
        console.warn("[Chatbot API]: Primary Gemini call failed, trying fallback:", geminiErr.message);
        if (hasWorkersAi) {
          const res = await queryWorkersAi();
          reply = res.reply;
          usedModel = res.model;
        } else if (openAiKey) {
          reply = await queryOpenAI(openAiKey);
        } else {
          return new Response(JSON.stringify({ error: `Gemini failed: ${geminiErr.message}` }), {
            status: 500,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
    } else if (!reply && openAiKey) {
      try {
        reply = await queryOpenAI(openAiKey);
      } catch (openaiErr) {
        console.warn("[Chatbot API]: Primary OpenAI call failed, trying fallback:", openaiErr.message);
        if (hasWorkersAi) {
          const res = await queryWorkersAi();
          reply = res.reply;
          usedModel = res.model;
        } else if (geminiKey) {
          reply = await queryGemini(geminiKey);
        } else {
          return new Response(JSON.stringify({ error: `OpenAI failed: ${openaiErr.message}` }), {
            status: 500,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
    } else if (!reply && geminiKey) {
      reply = await queryGemini(geminiKey);
    }

    return new Response(JSON.stringify({ reply }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...(usedModel ? { "X-Chat-Model": usedModel } : {})
      }
    });

  } catch (err) {
    console.error('[Chatbot API]: Unhandled error:', err);
    return new Response(JSON.stringify({ error: err.message || 'Internal server error' }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
