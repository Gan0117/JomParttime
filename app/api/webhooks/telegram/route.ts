import { NextRequest, NextResponse } from "next/server";
import {
  handleTelegramUpdate,
  type TelegramUpdate,
} from "@/backend/services/telegram.service";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const configuredSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (configuredSecret) {
    const incomingSecret = request.headers.get(
      "x-telegram-bot-api-secret-token"
    );
    if (incomingSecret !== configuredSecret) {
      return NextResponse.json(
        { ok: false, error: "Invalid webhook secret." },
        { status: 401 }
      );
    }
  }

  const update = (await request.json().catch(() => null)) as
    | TelegramUpdate
    | null;

  if (!update) {
    return NextResponse.json({ ok: true });
  }

  try {
    await handleTelegramUpdate(update);
  } catch (error) {
    console.error("[TELEGRAM_WEBHOOK] Unhandled update error:", error);
  }

  // Always return 200 OK on valid Telegram updates so Telegram does not infinitely retry
  return NextResponse.json({ ok: true });
}
