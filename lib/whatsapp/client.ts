import { getWhatsAppConfig } from "@/lib/whatsapp/config";

interface SendMessageResult {
  ok: boolean;
  status: number;
  body?: unknown;
  error?: string;
}

/**
 * Send a plain text WhatsApp message via Meta Cloud API.
 * Free tier: 1000 conversations/month, 24-hour user-initiated session window.
 */
export async function sendWhatsAppText(
  toPhone: string,
  body: string
): Promise<SendMessageResult> {
  const config = getWhatsAppConfig();

  if (!config) {
    // Dev mode without WhatsApp env vars — log so flows can still be tested
    console.warn("[whatsapp] not configured — would have sent:", { toPhone, body });
    return { ok: true, status: 200, body: { mocked: true } };
  }

  const url = `https://graph.facebook.com/${config.graphVersion}/${config.phoneNumberId}/messages`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: toPhone,
        type: "text",
        text: { preview_url: false, body },
      }),
    });

    const responseBody = await response.json().catch(() => null);

    if (!response.ok) {
      console.error("[whatsapp] send failed", response.status, responseBody);
      return {
        ok: false,
        status: response.status,
        body: responseBody,
        error: (responseBody as { error?: { message?: string } })?.error?.message,
      };
    }

    return { ok: true, status: response.status, body: responseBody };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[whatsapp] send error", message);
    return { ok: false, status: 500, error: message };
  }
}

/**
 * Verify webhook signature using app secret (Meta sends X-Hub-Signature-256).
 * Optional — Meta recommends but doesn't strictly require this.
 */
export async function verifyMetaSignature(
  rawBody: string,
  signature: string | null
): Promise<boolean> {
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  if (!appSecret || !signature) return true;

  const { createHmac, timingSafeEqual } = await import("node:crypto");
  const expected =
    "sha256=" +
    createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex");

  if (expected.length !== signature.length) return false;

  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}
