// functions/api/adsense.js

const mockPlacements = {
  "home-top": { slot: "1111111111", format: "auto", style: "display:block;" },
  "blog-sidebar": { slot: "2222222222", format: "rectangle", style: "display:inline-block;width:300px;height:250px;" },
  "article-mid": { slot: "3333333333", format: "horizontal", style: "display:block;text-align:center;" },
  "article-end": { slot: "4444444444", format: "auto", style: "display:block;" }
};

export async function onRequest(context) {
  if (context.request.method !== "GET") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json", "Allow": "GET" }
    });
  }
  return onRequestGet(context);
}

export async function onRequestGet(context) {
  try {
    const url = new URL(context.request.url);
    const rawPublisherId = url.searchParams.get("publisherId") || context.env?.ADSENSE_PUBLISHER_ID || "ca-pub-1234567890123456";

    // Sanitize Publisher ID to allow only alphanumeric characters and hyphens (max 64 chars)
    const sanitizedPublisherId = String(rawPublisherId).replace(/[^a-zA-Z0-9-]/g, "").slice(0, 64);

    // Validate Publisher ID format strictly (ca-pub- followed by 16 digits)
    const isValid = /^ca-pub-\d{16}$/.test(sanitizedPublisherId);

    const safePublisherId = sanitizedPublisherId || "ca-pub-1234567890123456";

    // Mock telemetry metrics
    const telemetry = {
      impressions: 12450,
      clicks: 342,
      ctr: 2.75, // %
      estimatedEarnings: 84.50, // USD
      currency: "USD"
    };

    return new Response(JSON.stringify({
      success: true,
      publisherId: safePublisherId,
      isValid,
      adsTxtDeclaration: `google.com, ${safePublisherId}, DIRECT, f08c47fec0942fa0`,
      placements: mockPlacements,
      telemetry: telemetry
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*"
      }
    });
  } catch (err) {
    console.error("[AdSense Proxy]: Unhandled error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
