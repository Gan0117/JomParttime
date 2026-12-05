import "server-only";
import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import {
  AuthError,
  clearUserCache,
  invalidateUserCacheById,
} from "@/backend/auth/session";
import { prisma } from "@/backend/db/prisma";
import {
  detectCaptureConflicts,
  getMytReferenceTimestamp,
} from "@/backend/services/capture.service";
import {
  createEmployerDraftJobsFromText,
  listUpcomingRosterForEmployerProfile,
} from "@/backend/services/employer-bot.service";
import {
  detectScheduleChangeWithIlmu,
  extractExternalJobWithIlmu,
} from "@/backend/services/ilmu.service";
import { expandExtractedJobDates } from "@/shared/lib/capture-dates";
import {
  canUseTelegramInlineUrl,
  formatEmployerDraftReply,
  formatEmployerRosterReply,
  formatTelegramCaptureReply,
  formatTelegramMissingInfoReply,
  parseTelegramCommand,
  validateMinimalTelegramJobInfo,
} from "@/shared/lib/telegram-utils";
import {
  buildMytShiftRange,
  type ExternalJobExtractionResult,
  type ScheduleChangeDetectionResult,
  type ScheduleConflictItem,
} from "@/shared/validations/capture";

export interface TelegramUpdate {
  update_id?: number;
  message?: {
    message_id?: number;
    chat?: {
      id: number | string;
    };
    text?: string;
    caption?: string;
  };
}

function getAppBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") ||
    "http://localhost:3000"
  );
}

export async function sendTelegramMessage(
  chatId: string | number,
  text: string,
  inlineButton?: { text: string; url: string }
): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    return false;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    const body: Record<string, unknown> = {
      chat_id: chatId,
      text,
    };

    if (inlineButton && canUseTelegramInlineUrl(inlineButton.url)) {
      body.reply_markup = {
        inline_keyboard: [[{ text: inlineButton.text, url: inlineButton.url }]],
      };
    }

    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      }
    );

    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function getWorkerTelegramStatus(
  userId: string,
  preloadedProfile?: {
    passportToken: string;
    telegramChatId: string | null;
  } | null
): Promise<{
  connected: boolean;
  botUsername: string | null;
  deepLink: string | null;
  linkCommand: string;
}> {
  const worker =
    preloadedProfile ??
    (await prisma.workerProfile.findUnique({
      where: { userId },
      select: { passportToken: true, telegramChatId: true },
    }));

  if (!worker) {
    throw new AuthError("FORBIDDEN", "Worker profile not found.", 403);
  }

  const botUsername =
    process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, "") ||
    null;

  const deepLink = botUsername
    ? `https://t.me/${botUsername}?start=${worker.passportToken}`
    : null;

  return {
    connected: Boolean(worker.telegramChatId),
    botUsername,
    deepLink,
    linkCommand: `/start ${worker.passportToken}`,
  };
}

export async function unlinkWorkerTelegram(userId: string): Promise<{
  connected: false;
}> {
  const worker = await prisma.workerProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!worker) {
    throw new AuthError("FORBIDDEN", "Worker profile not found.", 403);
  }

  await prisma.workerProfile.update({
    where: { id: worker.id },
    data: { telegramChatId: null },
  });
  invalidateUserCacheById(userId);

  return { connected: false };
}

export async function handleTelegramUpdate(
  update: TelegramUpdate
): Promise<{ handled: boolean; action?: string }> {
  const message = update?.message;
  const chatId = message?.chat?.id;
  if (!message || chatId === undefined || chatId === null) {
    return { handled: false };
  }

  const chatIdStr = String(chatId);
  const messageText = (message.text ?? message.caption ?? "").trim();
  const appUrl = getAppBaseUrl();
  const botPageUrl = `${appUrl}/bot`;

  if (!messageText) {
    await sendTelegramMessage(
      chatIdStr,
      `Please forward a text job message to capture it. Manage your connection at ${botPageUrl}`
    );
    return { handled: true, action: "EMPTY_TEXT" };
  }

  const command = parseTelegramCommand(messageText);

  if (command.type === "START_NO_TOKEN") {
    await sendTelegramMessage(
      chatIdStr,
      `Welcome to JomParttime Bot! Open ${botPageUrl} and click "Connect Telegram" to link your worker account.`
    );
    return { handled: true, action: "START_NO_TOKEN" };
  }

  if (command.type === "LINK_EMPLOYER") {
    const employer = await prisma.employerProfile.findUnique({
      where: { id: command.employerProfileId },
      select: { id: true },
    });

    if (!employer) {
      await sendTelegramMessage(
        chatIdStr,
        `Invalid or expired employer link token. Please open ${botPageUrl} and click "Open Telegram Bot".`
      );
      return { handled: true, action: "LINK_EMPLOYER_INVALID" };
    }

    // Prevent a single chatId from being linked to both Worker and Employer
    await prisma.workerProfile.updateMany({
      where: { telegramChatId: chatIdStr },
      data: { telegramChatId: null },
    });

    await prisma.employerProfile.update({
      where: { id: employer.id },
      data: { telegramChatId: chatIdStr },
    });
    clearUserCache();

    await sendTelegramMessage(
      chatIdStr,
      "✅ Connected to JomParttime (Employer / PIC Mode)! Send any shift blast to draft a job, or send /roster to view your upcoming crew."
    );
    return { handled: true, action: "LINKED_EMPLOYER" };
  }

  if (command.type === "LINK") {
    const worker = await prisma.workerProfile.findUnique({
      where: { passportToken: command.token },
      select: { id: true },
    });

    if (!worker) {
      await sendTelegramMessage(
        chatIdStr,
        `Invalid or expired link token. Please open ${botPageUrl} and click "Connect Telegram" to get your personal link.`
      );
      return { handled: true, action: "LINK_INVALID" };
    }

    // Prevent a single chatId from being linked to both Worker and Employer
    await prisma.employerProfile.updateMany({
      where: { telegramChatId: chatIdStr },
      data: { telegramChatId: null },
    });

    await prisma.workerProfile.update({
      where: { id: worker.id },
      data: { telegramChatId: chatIdStr },
    });
    clearUserCache();

    await sendTelegramMessage(
      chatIdStr,
      "✅ Connected to JomParttime! Forward any part-time job message here and ILMU AI will extract it for your review."
    );
    return { handled: true, action: "LINKED" };
  }

  if (command.type === "UNLINK") {
    await Promise.all([
      prisma.workerProfile.updateMany({
        where: { telegramChatId: chatIdStr },
        data: { telegramChatId: null },
      }),
      prisma.employerProfile.updateMany({
        where: { telegramChatId: chatIdStr },
        data: { telegramChatId: null },
      }),
    ]);
    clearUserCache();

    await sendTelegramMessage(
      chatIdStr,
      "Disconnected from JomParttime. You can reconnect anytime from your JomParttime Bot page."
    );
    return { handled: true, action: "UNLINKED" };
  }

  if (command.type === "ROSTER") {
    const employer = await prisma.employerProfile.findUnique({
      where: { telegramChatId: chatIdStr },
      select: { id: true },
    });

    if (!employer) {
      await sendTelegramMessage(
        chatIdStr,
        `The /roster command is for linked Employer / PIC accounts. Link your employer account at ${botPageUrl}.`
      );
      return { handled: true, action: "ROSTER_UNLINKED" };
    }

    const rosterJobs = await listUpcomingRosterForEmployerProfile(employer.id);
    const rosterReply = formatEmployerRosterReply(rosterJobs);
    await sendTelegramMessage(chatIdStr, rosterReply, {
      text: "Open Employer Bot Dashboard",
      url: botPageUrl,
    });
    return { handled: true, action: "ROSTER_SENT" };
  }

  // Automated Job Message Capture (Worker OR Employer)
  const worker = await prisma.workerProfile.findUnique({
    where: { telegramChatId: chatIdStr },
    select: { id: true },
  });

  if (!worker) {
    const employer = await prisma.employerProfile.findUnique({
      where: { telegramChatId: chatIdStr },
      select: { id: true },
    });

    if (employer) {
      const referenceNowMyt = getMytReferenceTimestamp();
      let employerExtraction: ExternalJobExtractionResult | null = null;
      try {
        employerExtraction = await extractExternalJobWithIlmu({
          originalText: command.text,
          referenceNowMyt,
        });
      } catch {
        employerExtraction = null;
      }

      const empDates = employerExtraction
        ? expandExtractedJobDates(employerExtraction)
        : [];
      const minCheck = validateMinimalTelegramJobInfo(
        employerExtraction,
        empDates,
        command.text
      );
      if (!minCheck.valid) {
        await sendTelegramMessage(
          chatIdStr,
          formatTelegramMissingInfoReply(minCheck.missing)
        );
        return { handled: true, action: "REJECTED_INCOMPLETE" };
      }

      const drafted = await createEmployerDraftJobsFromText(
        employer.id,
        command.text
      );
      const contactLine = [
        employerExtraction?.contactPerson,
        employerExtraction?.contactInformation,
      ]
        .filter((v) => Boolean(v && v.trim()))
        .join(" · ");
      const replyText = formatEmployerDraftReply({
        jobCount: drafted.jobs.length,
        title: drafted.summary.title,
        dates: drafted.summary.dates,
        startTime: drafted.summary.startTime,
        endTime: drafted.summary.endTime,
        venue: drafted.summary.venue,
        payLabel: drafted.summary.payLabel,
        requiredWorkers: drafted.summary.requiredWorkers,
        defaultedDateTime: drafted.summary.defaultedDateTime,
        dressCode: employerExtraction?.dressCode ?? null,
        paymentTerm: employerExtraction?.paymentTerm ?? null,
        jobScope: employerExtraction?.jobScope ?? null,
        contact: contactLine || null,
        botPageUrl,
      });

      await sendTelegramMessage(chatIdStr, replyText, {
        text: "Review, Edit & Publish in JomParttime",
        url: botPageUrl,
      });
      return { handled: true, action: "EMPLOYER_DRAFT_CREATED" };
    }

    await sendTelegramMessage(
      chatIdStr,
      `Your Telegram is not linked to JomParttime yet. Open ${botPageUrl} and click "Connect Telegram" first.`
    );
    return { handled: true, action: "UNLINKED_USER" };
  }

  const referenceNowMyt = getMytReferenceTimestamp();
  let extraction: ExternalJobExtractionResult | null = null;
  const conflicts: ScheduleConflictItem[] = [];
  let scheduleChange: ScheduleChangeDetectionResult | null = null;

  try {
    extraction = await extractExternalJobWithIlmu({
      originalText: command.text,
      referenceNowMyt,
    });
  } catch {
    extraction = null;
  }

  const dates = extraction ? expandExtractedJobDates(extraction) : [];
  const minCheck = validateMinimalTelegramJobInfo(
    extraction,
    dates,
    command.text
  );
  if (!minCheck.valid || !extraction) {
    await sendTelegramMessage(
      chatIdStr,
      formatTelegramMissingInfoReply(minCheck.missing)
    );
    return { handled: true, action: "REJECTED_INCOMPLETE" };
  }

  const batchId = dates.length > 1 ? crypto.randomUUID() : undefined;

  for (const dateStr of dates) {
    let startAt: Date | null = null;
    let endAt: Date | null = null;

    if (extraction.startTime && extraction.endTime) {
      const range = buildMytShiftRange(
        dateStr,
        extraction.startTime,
        extraction.endTime
      );
      if (
        !Number.isNaN(range.startAt.getTime()) &&
        !Number.isNaN(range.endAt.getTime()) &&
        range.endAt > range.startAt
      ) {
        startAt = range.startAt;
        endAt = range.endAt;
        try {
          const dayConflicts = await detectCaptureConflicts(
            worker.id,
            startAt,
            endAt
          );
          conflicts.push(...dayConflicts);
        } catch {
          // Ignore conflict check errors so capture still succeeds
        }
      }
    }

    const perDayExtractedJson = {
      ...extraction,
      capturedDate: dateStr,
      ...(batchId ? { batchId } : {}),
    } as unknown as Prisma.InputJsonValue;

    await prisma.jobCapture.create({
      data: {
        workerId: worker.id,
        source: "TELEGRAM",
        originalText: command.text,
        extractedData: perDayExtractedJson,
        // Strict Human-in-the-Loop: never auto-confirm from webhook
        commitmentStatus: "PENDING_CONFIRMATION",
        jobTitle: extraction.jobTitle ?? null,
        companyName: extraction.companyName ?? null,
        venue: extraction.venue ?? null,
        startAt,
        endAt,
        hourlyRate:
          extraction.hourlyRate !== null &&
          extraction.hourlyRate !== undefined
            ? new Prisma.Decimal(extraction.hourlyRate)
            : null,
        dressCode: extraction.dressCode ?? null,
        reportingInstructions: extraction.reportingInstructions ?? null,
      },
    });
  }

  try {
    const confirmedCaptures = await prisma.jobCapture.findMany({
      where: { workerId: worker.id, commitmentStatus: "CONFIRMED" },
      orderBy: { startAt: "asc" },
      take: 25,
    });

    if (confirmedCaptures.length > 0) {
      scheduleChange = await detectScheduleChangeWithIlmu({
        newMessage: command.text,
        existingCommitments: confirmedCaptures.map((cap) => ({
          id: cap.id,
          title: cap.jobTitle,
          companyName: cap.companyName,
          venue: cap.venue,
          startAt: cap.startAt ? cap.startAt.toISOString() : null,
          endAt: cap.endAt ? cap.endAt.toISOString() : null,
          hourlyRate: cap.hourlyRate ? Number(cap.hourlyRate) : null,
          dressCode: cap.dressCode,
          reportingInstructions: cap.reportingInstructions,
        })),
        referenceNowMyt,
      });
    }
  } catch {
    scheduleChange = null;
  }

  const replyText = formatTelegramCaptureReply({
    extraction,
    dates,
    originalText: command.text,
    conflicts,
    scheduleChange,
    botPageUrl,
  });

  await sendTelegramMessage(chatIdStr, replyText, {
    text: "Review & Confirm in JomParttime",
    url: botPageUrl,
  });

  return { handled: true, action: "CAPTURED" };
}
