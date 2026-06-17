const META_PIXEL_ID = "906343989147079";
const META_GRAPH_VERSION = "v20.0";
const ALLOWED_EVENTS = new Set(["PageView"]);

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function cleanString(value, maxLength) {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim().slice(0, maxLength);
}

export async function onRequestPost({ request, env }) {
  if (!env.META_CAPI_TOKEN) {
    return jsonResponse({ ok: false, error: "missing_meta_token" }, 500);
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "invalid_json" }, 400);
  }

  const eventName = cleanString(body.event_name, 64);

  if (!ALLOWED_EVENTS.has(eventName)) {
    return jsonResponse({ ok: false, error: "unsupported_event" }, 400);
  }

  const eventId = cleanString(body.event_id, 128);
  const eventSourceUrl = cleanString(body.event_source_url, 2048) || request.headers.get("referer") || "";
  const userAgent = request.headers.get("user-agent") || "";
  const clientIp = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "";

  const userData = {};

  if (userAgent) {
    userData.client_user_agent = userAgent;
  }

  if (clientIp) {
    userData.client_ip_address = clientIp;
  }

  const payload = {
    data: [
      {
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        action_source: "website",
        event_id: eventId,
        event_source_url: eventSourceUrl,
        user_data: userData,
      },
    ],
  };

  if (env.META_TEST_EVENT_CODE) {
    payload.test_event_code = env.META_TEST_EVENT_CODE;
  }

  const metaUrl = `https://graph.facebook.com/${META_GRAPH_VERSION}/${META_PIXEL_ID}/events`;
  const metaResponse = await fetch(`${metaUrl}?access_token=${encodeURIComponent(env.META_CAPI_TOKEN)}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!metaResponse.ok) {
    return jsonResponse({ ok: false, error: "meta_request_failed", status: metaResponse.status }, 502);
  }

  return jsonResponse({ ok: true });
}

export function onRequestGet() {
  return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
}
