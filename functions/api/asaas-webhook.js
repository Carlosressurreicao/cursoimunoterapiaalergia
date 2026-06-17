const META_PIXEL_ID = "906343989147079";
const META_GRAPH_VERSION = "v20.0";
const PURCHASE_EVENTS = new Set(["PAYMENT_RECEIVED", "PAYMENT_CONFIRMED"]);
const COURSE_NAME = "Curso de Imunoterapia em Alergia";
const EVENT_SOURCE_URL = "https://cursoimunoterapiaalergia.com";
const COURSE_PAYMENT_LINK_MARKERS = [
  "ypqffda7y829qrw3",
  "9xzi92oodjm2gbzq",
  "4x81ic964hyr77zw",
  "jvy9wj14oq7gz363",
  "5mv2mm1ss2jv797e",
];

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

function cleanNumber(value) {
  const numberValue = Number(value);

  if (!Number.isFinite(numberValue) || numberValue <= 0) {
    return 0;
  }

  return Math.round(numberValue * 100) / 100;
}

function normalizeEmail(value) {
  return cleanString(value, 320).toLowerCase();
}

function normalizePhone(value) {
  return cleanString(value, 32).replace(/\D/g, "");
}

function normalizeExternalId(value) {
  return cleanString(value, 128).toLowerCase();
}

async function sha256(value) {
  if (!value) {
    return "";
  }

  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function getPaymentCustomer(payment) {
  if (!payment || typeof payment !== "object") {
    return null;
  }

  if (payment.customer && typeof payment.customer === "object") {
    return payment.customer;
  }

  return null;
}

async function buildUserData(payment) {
  const customer = getPaymentCustomer(payment);
  const email = normalizeEmail(payment?.email || customer?.email);
  const phone = normalizePhone(payment?.phone || payment?.mobilePhone || customer?.phone || customer?.mobilePhone);
  const externalId = normalizeExternalId(payment?.customer?.id || payment?.customer || payment?.subscription || payment?.id);
  const userData = {};

  if (email) {
    userData.em = [await sha256(email)];
  }

  if (phone) {
    userData.ph = [await sha256(phone)];
  }

  if (externalId) {
    userData.external_id = [await sha256(externalId)];
  }

  return userData;
}

function buildCustomData(payment) {
  const value = cleanNumber(payment?.value || payment?.netValue);
  const description = cleanString(payment?.description, 256);
  const billingType = cleanString(payment?.billingType, 64);

  const customData = {
    currency: "BRL",
    content_name: description || COURSE_NAME,
    content_type: "product",
  };

  if (value) {
    customData.value = value;
  }

  if (billingType) {
    customData.payment_method = billingType;
  }

  return customData;
}

function isCoursePayment(payment) {
  const paymentPayload = JSON.stringify(payment || {}).toLowerCase();

  return COURSE_PAYMENT_LINK_MARKERS.some((marker) => paymentPayload.includes(marker));
}

async function sendPurchaseToMeta({ env, eventId, payment }) {
  const payload = {
    data: [
      {
        event_name: "Purchase",
        event_time: Math.floor(Date.now() / 1000),
        action_source: "website",
        event_id: eventId,
        event_source_url: EVENT_SOURCE_URL,
        user_data: await buildUserData(payment),
        custom_data: buildCustomData(payment),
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
    return {
      ok: false,
      status: metaResponse.status,
      body: await metaResponse.text(),
    };
  }

  return {
    ok: true,
    status: metaResponse.status,
  };
}

export async function onRequestPost({ request, env }) {
  if (!env.ASAAS_WEBHOOK_TOKEN) {
    return jsonResponse({ ok: false, error: "missing_asaas_webhook_token" }, 500);
  }

  if (!env.META_CAPI_TOKEN) {
    return jsonResponse({ ok: false, error: "missing_meta_token" }, 500);
  }

  const receivedToken = request.headers.get("asaas-access-token") || "";

  if (receivedToken !== env.ASAAS_WEBHOOK_TOKEN) {
    return jsonResponse({ ok: false, error: "invalid_asaas_token" }, 401);
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "invalid_json" }, 400);
  }

  const asaasEventId = cleanString(body.id, 128);
  const asaasEventName = cleanString(body.event, 64);
  const payment = body.payment;

  if (!PURCHASE_EVENTS.has(asaasEventName)) {
    return jsonResponse({ ok: true, ignored: true, event: asaasEventName });
  }

  if (!asaasEventId || !payment || typeof payment !== "object") {
    return jsonResponse({ ok: false, error: "invalid_payment_event" }, 400);
  }

  if (!isCoursePayment(payment)) {
    return jsonResponse({ ok: true, ignored: true, reason: "not_course_payment_link" });
  }

  const metaResult = await sendPurchaseToMeta({
    env,
    eventId: asaasEventId,
    payment,
  });

  if (!metaResult.ok) {
    return jsonResponse(
      { ok: false, error: "meta_request_failed", status: metaResult.status },
      502
    );
  }

  return jsonResponse({ ok: true, event: "Purchase", event_id: asaasEventId });
}

export function onRequestGet() {
  return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
}
