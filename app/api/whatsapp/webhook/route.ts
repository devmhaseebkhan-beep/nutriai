import { NextResponse } from "next/server";
import { getWhatsAppConfig } from "@/lib/whatsapp/config";
import { sendWhatsAppText, verifyMetaSignature } from "@/lib/whatsapp/client";
import { routeWhatsAppMessage } from "@/lib/whatsapp/flows";
import {
  getWhatsappUserAsync,
  upsertWhatsappUserAsync,
} from "@/lib/db/repositories-async";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ---------------------------------------------------------------------------
// GET /api/whatsapp/webhook — Meta webhook verification
// Meta calls this with query params: hub.mode, hub.verify_token, hub.challenge
// ---------------------------------------------------------------------------
export async function GET(request: Request) {
  const config = getWhatsAppConfig();
  const { searchParams } = new URL(request.url);

  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (!config) {
    return new NextResponse("WhatsApp not configured", { status: 503 });
  }

  if (mode === "subscribe" && token === config.verifyToken && challenge) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "content-type": "text/plain" },
    });
  }

  return new NextResponse("Forbidden", { status: 403 });
}

// ---------------------------------------------------------------------------
// POST /api/whatsapp/webhook — Inbound messages from Meta
// ---------------------------------------------------------------------------

interface MetaTextMessage {
  from: string;
  id: string;
  timestamp: string;
  type: string;
  text?: { body: string };
}

interface MetaWebhookPayload {
  object?: string;
  entry?: Array<{
    id: string;
    changes: Array<{
      field: string;
      value: {
        messaging_product?: string;
        messages?: MetaTextMessage[];
        statuses?: unknown[];
      };
    }>;
  }>;
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  const signatureOk = await verifyMetaSignature(rawBody, signature);
  if (!signatureOk) {
    return new NextResponse("Invalid signature", { status: 401 });
  }

  let payload: MetaWebhookPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new NextResponse("Invalid JSON", { status: 400 });
  }

  // Acknowledge fast — Meta retries if we take longer than ~20s
  const messages = extractMessages(payload);

  // Fire-and-forget processing — but await in dev so logs are visible
  await Promise.all(messages.map(processMessage));

  return NextResponse.json({ received: messages.length });
}

function extractMessages(payload: MetaWebhookPayload): MetaTextMessage[] {
  const messages: MetaTextMessage[] = [];

  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const message of change.value.messages ?? []) {
        if (message.type === "text" && message.text?.body) {
          messages.push(message);
        }
      }
    }
  }

  return messages;
}

async function processMessage(message: MetaTextMessage): Promise<void> {
  const phone = message.from;
  const text = message.text?.body ?? "";

  if (!text.trim()) return;

  try {
    const conversation = await getWhatsappUserAsync(phone);
    await upsertWhatsappUserAsync(phone, {
      last_message_at: new Date(Number(message.timestamp) * 1000).toISOString(),
    });

    const result = await routeWhatsAppMessage(phone, text, conversation);
    await sendWhatsAppText(phone, result.reply);
  } catch (error) {
    console.error("[whatsapp] processing failed", error);
    await sendWhatsAppText(
      phone,
      "Sorry, kuch error aaya. Thodi der baad try karein."
    );
  }
}
