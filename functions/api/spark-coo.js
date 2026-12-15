// functions/api/spark-coo.js
// Live AI Chief Operating Officer (Gemini Spark COO) Serverless Engine for Operations & OnlineJobs.ph VA Management
import { verifyAdminRequest } from '../../utils/backend-auth.js';

async function callGeminiJson(apiKey, systemPrompt, userPrompt, primaryModel = 'gemini-3.5-flash') {
  const models = [primaryModel, 'gemini-3.5-flash-lite'];
  let lastErr = '';

  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.35
            }
          })
        }
      );

      if (res.ok) {
        const data = await res.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const cleaned = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
        if (cleaned) {
          return { model, data: JSON.parse(cleaned) };
        }
      } else {
        lastErr = `${model}: HTTP ${res.status} ${(await res.text()).slice(0, 180)}`;
      }
    } catch (err) {
      lastErr = `${model}: ${err.message}`;
    }
  }

  throw new Error(lastErr || 'Gemini COO request failed');
}

export async function onRequestPost(context) {
  const { request, env } = context;

  const authCheck = await verifyAdminRequest(request, env, { allowEditor: false, allowDevLocalhost: true });
  if (!authCheck.authorized) {
    return new Response(JSON.stringify({ error: 'Forbidden: Admin authorization required for Gemini Spark COO.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const geminiKey = env?.GEMINI_API_KEY || env?.GOOGLE_GENAI_API_KEY;
  if (!geminiKey) {
    return new Response(JSON.stringify({ error: 'GEMINI_API_KEY is not configured in Cloudflare Pages secrets.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const action = body.action || 'shift_audit';
  const modelName = env?.GEMINI_MODEL || 'gemini-3.5-flash';

  try {
    if (action === 'shift_audit') {
      const snapshot = body.snapshot || {};
      const systemPrompt = `You are Gemini Spark, the Chief Operating Officer (COO) for a zero-build business platform running on Cloudflare Pages, Stripe, Wise Business (international VA payroll), and OnlineJobs.ph (virtual assistant hiring).
Return strict JSON with keys:
- executiveSummary (string, 2-3 crisp sentences)
- priorityAlerts (array of { severity: "high"|"medium"|"low", area: string, message: string })
- recommendedTasks (array of { title: string, tier: "LEVEL 1: READ & AUDIT"|"LEVEL 2: DRAFT & PREPARE"|"LEVEL 3: EXECUTE & DISBURSE", category: string, rationale: string })
- vaDelegations (array of { taskTitle: string, recommendedRole: string, priority: "high"|"medium"|"low" })
- payrollRecommendation (object: { requiresApproval: boolean, summary: string })
Never invent fake dollar amounts or pretend money was transferred.`;

      const userPrompt = `Analyze this live operational snapshot and produce an actionable COO shift report:\n${JSON.stringify(snapshot, null, 2)}`;
      const result = await callGeminiJson(geminiKey, systemPrompt, userPrompt, modelName);

      return new Response(JSON.stringify({
        success: true,
        action,
        model: result.model,
        timestamp: new Date().toISOString(),
        report: result.data
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (action === 'screen_candidate') {
      const candidate = body.candidate || {};
      const roleRequirements = body.roleRequirements || 'General Operations / Content & Digital Marketing VA';
      const systemPrompt = `You are Gemini Spark COO screening a Virtual Assistant applicant from OnlineJobs.ph.
Return strict JSON with keys:
- fitScore (number 0-100)
- recommendation ("STRONG_HIRE" | "INTERVIEW" | "HOLD" | "PASS")
- strengths (array of strings)
- risksOrGaps (array of strings)
- interviewQuestions (array of 4 targeted practical questions)
- onboardingTasks (array of 3 Day-1 Kanban tasks for Foundation & Wise setup)`;

      const userPrompt = `Role Requirements: ${roleRequirements}\nCandidate Profile:\n${JSON.stringify(candidate, null, 2)}`;
      const result = await callGeminiJson(geminiKey, systemPrompt, userPrompt, modelName);

      return new Response(JSON.stringify({
        success: true,
        action,
        model: result.model,
        screening: result.data
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (action === 'draft_job_post') {
      const roleTitle = body.roleTitle || 'Operations & Content Virtual Assistant';
      const budgetHourly = body.budgetHourly || 7;
      const skills = Array.isArray(body.skills) ? body.skills.join(', ') : (body.skills || 'Content Editing, SEO, Admin Ops');
      const systemPrompt = `You are Gemini Spark COO drafting a high-signal job post formatted specifically for OnlineJobs.ph (including an anti-spam screening codeword test so only attentive Filipino VAs pass).
Return strict JSON with keys:
- title (string)
- monthlyBudgetUsd (number)
- screeningCodeword (string)
- jobDescription (string, clean ready-to-paste OnlineJobs.ph listing)
- requiredSkills (array of strings)`;

      const userPrompt = `Draft an OnlineJobs.ph job post for: ${roleTitle}\nTarget hourly budget: $${budgetHourly}/hr\nKey skills: ${skills}`;
      const result = await callGeminiJson(geminiKey, systemPrompt, userPrompt, modelName);

      return new Response(JSON.stringify({
        success: true,
        action,
        model: result.model,
        jobPost: result.data
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ error: `Unknown Spark COO action: ${action}` }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    console.error('[Spark COO Error]:', err);
    return new Response(JSON.stringify({ error: err.message || 'Spark COO execution failed' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
