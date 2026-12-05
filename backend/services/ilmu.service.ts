import "server-only";
import sharp from "sharp";
import type { z } from "zod";
import { detectPayUnitFromText } from "@/shared/lib/pay-utils";
import {
  externalJobExtractionSchema,
  scheduleChangeDetectionSchema,
  type ExistingCommitmentSummary,
  type ExternalJobExtractionResult,
  type ScheduleChangeDetectionResult,
} from "@/shared/validations/capture";
import {
  comCardExtractionSchema,
  type ComCardExtractionResult,
} from "@/shared/validations/profile";

export type IlmuContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

function isIlmuMockEnabled(): boolean {
  return process.env.ILMU_USE_MOCK?.trim().toLowerCase() === "true";
}

function logIlmuMockUsage(): void {
  console.info(
    "[ILMU_MOCK] ILMU_USE_MOCK=true — returning deterministic mock extraction (no API tokens used)."
  );
}

function getTomorrowMytDate(referenceNowMyt: string): string {
  const parsed = new Date(referenceNowMyt);
  const base = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const tomorrow = new Date(base.getTime() + 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(tomorrow);
}

export class IlmuServiceError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 503) {
    super(message);
    this.name = "IlmuServiceError";
    this.code = code;
    this.status = status;
  }
}

function stripMarkdownJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  return trimmed;
}

function resolveAiTimeoutMs(explicitTimeoutMs?: number): number {
  if (typeof explicitTimeoutMs === "number" && Number.isFinite(explicitTimeoutMs) && explicitTimeoutMs > 0) {
    return explicitTimeoutMs;
  }
  const envTimeout = Number(process.env.ILMU_TIMEOUT_MS);
  if (Number.isFinite(envTimeout) && envTimeout > 0) {
    return envTimeout;
  }
  const hasGeminiFallback = Boolean(
    process.env.GOOGLE_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim()
  );
  return hasGeminiFallback ? 35000 : 55000;
}

async function optimizeDataUrlForAi(url: string): Promise<string> {
  const match = url.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
  if (!match) return url;
  try {
    const rawBuffer = Buffer.from(match[2], "base64");
    const resized = await sharp(rawBuffer)
      .rotate()
      .resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer();
    return `data:image/jpeg;base64,${resized.toString("base64")}`;
  } catch {
    return url;
  }
}

async function optimizeUserContent(
  userContent: string | IlmuContentPart[]
): Promise<string | IlmuContentPart[]> {
  if (typeof userContent === "string") return userContent;
  return Promise.all(
    userContent.map(async (part) => {
      if (part.type !== "image_url") return part;
      return {
        type: "image_url" as const,
        image_url: { url: await optimizeDataUrlForAi(part.image_url.url) },
      };
    })
  );
}

async function callIlmuPrimary<T>({
  systemPrompt,
  userContent,
  schema,
  timeoutMs,
}: {
  systemPrompt: string;
  userContent: string | IlmuContentPart[];
  schema: z.ZodType<T>;
  timeoutMs: number;
}): Promise<T> {
  const baseUrl = process.env.ILMU_API_BASE_URL?.trim();
  const apiKey = process.env.ILMU_API_KEY?.trim();
  const model = process.env.ILMU_MODEL?.trim() || "ilmu-text";

  if (!baseUrl || !apiKey) {
    throw new IlmuServiceError(
      "AI_UNAVAILABLE",
      "ILMU AI is not configured. Please enter your profile details manually.",
      503
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const endpoint = `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new IlmuServiceError(
        "AI_UNAVAILABLE",
        `ILMU AI returned HTTP ${response.status}.`,
        502
      );
    }

    const payload = (await response.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    } | null;

    const rawContent = payload?.choices?.[0]?.message?.content;
    if (!rawContent || typeof rawContent !== "string") {
      throw new IlmuServiceError(
        "AI_UNAVAILABLE",
        "ILMU AI returned an empty response. Please enter your details manually.",
        502
      );
    }

    const cleanedJson = stripMarkdownJsonFences(rawContent);
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(cleanedJson);
    } catch {
      throw new IlmuServiceError(
        "AI_UNAVAILABLE",
        "ILMU AI returned malformed output. Please enter your details manually.",
        502
      );
    }

    const validated = schema.safeParse(parsedJson);
    if (!validated.success) {
      throw new IlmuServiceError(
        "AI_UNAVAILABLE",
        "ILMU AI output did not match the expected profile schema. Please enter your details manually.",
        502
      );
    }

    return validated.data;
  } catch (error) {
    if (error instanceof IlmuServiceError) {
      throw error;
    }

    if (error instanceof Error && error.name === "AbortError") {
      throw new IlmuServiceError(
        "AI_UNAVAILABLE",
        `ILMU AI timed out after ${Math.round(timeoutMs / 1000)} seconds. Please enter your details manually.`,
        504
      );
    }

    throw new IlmuServiceError(
      "AI_UNAVAILABLE",
      "Unable to reach ILMU AI right now. Please enter your details manually.",
      503
    );
  } finally {
    clearTimeout(timer);
  }
}

type GeminiPart =
  | { text: string }
  | { inline_data: { mime_type: string; data: string } };

function toGeminiParts(userContent: string | IlmuContentPart[]): GeminiPart[] {
  if (typeof userContent === "string") {
    return [{ text: userContent }];
  }
  const parts: GeminiPart[] = [];
  for (const part of userContent) {
    if (part.type === "text") {
      parts.push({ text: part.text });
    } else if (part.type === "image_url") {
      const match = part.image_url.url.match(/^data:([^;]+);base64,([\s\S]+)$/);
      if (match) {
        parts.push({
          inline_data: {
            mime_type: match[1],
            data: match[2],
          },
        });
      }
    }
  }
  return parts.length ? parts : [{ text: "" }];
}

async function callGeminiFallback<T>({
  systemPrompt,
  userContent,
  schema,
  apiKey,
}: {
  systemPrompt: string;
  userContent: string | IlmuContentPart[];
  schema: z.ZodType<T>;
  apiKey: string;
}): Promise<T> {
  const geminiModel = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      geminiModel
    )}:generateContent`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: toGeminiParts(userContent) }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new IlmuServiceError(
        "AI_UNAVAILABLE",
        "AI extraction timed out. Please enter your details manually.",
        504
      );
    }

    const payload = (await response.json().catch(() => null)) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string | null }> };
      }>;
    } | null;

    const rawText =
      payload?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("") ?? "";

    if (!rawText.trim()) {
      throw new IlmuServiceError(
        "AI_UNAVAILABLE",
        "AI extraction timed out. Please enter your details manually.",
        504
      );
    }

    const cleanedJson = stripMarkdownJsonFences(rawText);
    const parsedJson = JSON.parse(cleanedJson);
    const validated = schema.safeParse(parsedJson);
    if (!validated.success) {
      throw new IlmuServiceError(
        "AI_UNAVAILABLE",
        "AI extraction timed out. Please enter your details manually.",
        504
      );
    }

    return validated.data;
  } catch (error) {
    if (error instanceof IlmuServiceError) {
      throw error;
    }
    throw new IlmuServiceError(
      "AI_UNAVAILABLE",
      "AI extraction timed out. Please enter your details manually.",
      504
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function callIlmuJson<T>({
  systemPrompt,
  userContent,
  schema,
  timeoutMs,
}: {
  systemPrompt: string;
  userContent: string | IlmuContentPart[];
  schema: z.ZodType<T>;
  timeoutMs?: number;
}): Promise<T> {
  const preparedContent = await optimizeUserContent(userContent);
  const resolvedTimeout = resolveAiTimeoutMs(timeoutMs);
  const googleApiKey =
    process.env.GOOGLE_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim();

  try {
    return await callIlmuPrimary({
      systemPrompt,
      userContent: preparedContent,
      schema,
      timeoutMs: resolvedTimeout,
    });
  } catch (error) {
    if (error instanceof IlmuServiceError && googleApiKey) {
      console.warn(
        "[AI_FALLBACK] ILMU AI failed/timed out, falling back to Google Gemini:",
        error.message
      );
      return callGeminiFallback({
        systemPrompt,
        userContent: preparedContent,
        schema,
        apiKey: googleApiKey,
      });
    }
    throw error;
  }
}

const COMCARD_SYSTEM_PROMPT = `You are the JomParttime Worker Profile Extraction Assistant.

Your task is to extract structured worker information from Malaysian ComCards and resumes.

IMPORTANT:
- A ComCard (Composite Card) is a worker's personal talent and profile card. It is NEVER a job advertisement.
- Understand English, Bahasa Melayu, Manglish, and Chinese.
- Extract ONLY information explicitly present in the document.
- Do NOT invent missing information.
- Do NOT infer height, weight, languages, or experience.
- Preserve missing or unclear fields as null (or [] for arrays).
- All extracted information requires worker confirmation.

Return ONLY valid JSON matching this exact schema:
{
  "documentType": "WORKER_COMCARD",
  "fullName": string | null,
  "headline": string | null,
  "languages": string[],
  "skills": string[],
  "heightCm": number | null,
  "weightKg": number | null,
  "experience": [
    {
      "role": string | null,
      "eventName": string | null,
      "description": string | null,
      "year": string | null
    }
  ],
  "introduction": string | null,
  "portfolioReferences": string[],
  "confidence": number,
  "requiresUserConfirmation": true
}`;

export async function extractComCardWithIlmu(input: {
  textContent?: string;
  imageBase64?: string;
  mimeType?: string;
}): Promise<ComCardExtractionResult> {
  if (isIlmuMockEnabled()) {
    logIlmuMockUsage();
    return comCardExtractionSchema.parse({
      documentType: "WORKER_COMCARD",
      fullName: "Aina Sofea",
      headline: "Bilingual Event Crew & Brand Promoter",
      languages: ["English", "Bahasa Melayu", "Mandarin"],
      skills: ["Event Crew", "Registration", "Promoter"],
      heightCm: null,
      weightKg: null,
      experience: [
        {
          role: "Event Crew",
          eventName: "KL Tech Expo",
          description: "Registration counter and VIP ushering",
          year: "2026",
        },
      ],
      introduction:
        "Experienced Malaysian event crew and promoter available for Klang Valley weekend shifts.",
      portfolioReferences: [],
      confidence: 0.95,
      requiresUserConfirmation: true,
    });
  }

  const parts: IlmuContentPart[] = [];

  if (input.textContent?.trim()) {
    parts.push({
      type: "text",
      text: `Extract worker ComCard/resume profile details from this text:\n\n${input.textContent.trim()}`,
    });
  }

  if (input.imageBase64 && input.mimeType?.startsWith("image/")) {
    if (parts.length === 0) {
      parts.push({
        type: "text",
        text: "Extract worker ComCard/resume profile details from this image.",
      });
    }
    parts.push({
      type: "image_url",
      image_url: {
        url: `data:${input.mimeType};base64,${input.imageBase64}`,
      },
    });
  }

  if (parts.length === 0) {
    throw new IlmuServiceError(
      "VALIDATION_ERROR",
      "Provide a ComCard image or paste ComCard/resume text to extract.",
      400
    );
  }

  const userContent =
    parts.length === 1 && parts[0].type === "text" ? parts[0].text : parts;

  return callIlmuJson({
    systemPrompt: COMCARD_SYSTEM_PROMPT,
    userContent,
    schema: comCardExtractionSchema,
    timeoutMs: 15000,
  });
}

const EXTERNAL_JOB_SYSTEM_PROMPT = `You are the JomParttime Job Extraction Assistant.

Your task is to convert informal Malaysian part-time work conversations (WhatsApp, Telegram, DM) into structured work commitment previews.

IMPORTANT:
- Understand English, Bahasa Melayu, Manglish, Chinese, and mixed code-switching (e.g. "esok 10am-6pm Mid Valley confirm ah, RM13/hr, black tee").
- Resolve relative dates ("esok", "tmr", "today", "this Sat", "星期六") strictly using the provided reference timestamp in Asia/Kuala_Lumpur (UTC+8).
- If a shift spans multiple days (e.g. "11-14 Dec", "Fri-Sun", "12 & 14 Dec"), set jobDate to the first day, endDate to the last day, and list every shift date in jobDates.
- Distinguish job invitations/offers from confirmed shifts; always output commitmentStatus as "PENDING_CONFIRMATION" because the worker must confirm.
- NEVER invent missing pay, dates, times, or venues — preserve missing or unclear fields as null (and list them in missingFields or ambiguities).
- Also extract extra job details when explicitly present: neededPax (integer headcount, e.g. 4), paymentTerm (e.g. "Cash on the spot", "Bank transfer within 7 days"), jobScope (concise responsibilities summary), dressCode, contactPerson, and contactInformation (leave missing ones null).
- Preserve Malaysian Ringgit as "MYR" and distinguish hourlyRate from totalPayment.
- Pay unit classification (set payUnit strictly):
  - "RM13/hr", "per hour", "sejam" -> hourlyRate: 13, totalPayment: null, payUnit: "HOURLY"
  - "RM150/day", "per day", "sehari" -> hourlyRate: null, totalPayment: 150, payUnit: "DAILY"
  - "RM900 in total", "RM900 total", "lump sum", "all in" -> hourlyRate: null, totalPayment: 900, payUnit: "TOTAL"
- Return ONLY valid JSON matching the exact schema:
{
  "documentType": "EXTERNAL_JOB_COMMITMENT",
  "jobTitle": string | null,
  "companyName": string | null,
  "jobDate": "YYYY-MM-DD" | null,
  "endDate": "YYYY-MM-DD" | null,
  "jobDates": ["YYYY-MM-DD"],
  "startTime": "HH:mm" | null,
  "endTime": "HH:mm" | null,
  "venue": string | null,
  "address": string | null,
  "hourlyRate": number | null,
  "totalPayment": number | null,
  "payUnit": "HOURLY" | "DAILY" | "TOTAL" | null,
  "currency": "MYR",
  "dressCode": string | null,
  "reportingInstructions": string | null,
  "neededPax": number | null,
  "paymentTerm": string | null,
  "jobScope": string | null,
  "requiredSkills": string[],
  "contactPerson": string | null,
  "contactInformation": string | null,
  "sourceLanguage": string[],
  "commitmentStatus": "PENDING_CONFIRMATION",
  "missingFields": string[],
  "ambiguities": string[],
  "confidence": number,
  "requiresUserConfirmation": true
}`;

export async function extractExternalJobWithIlmu(input: {
  originalText?: string;
  imageBase64?: string;
  mimeType?: string;
  referenceNowMyt: string;
}): Promise<ExternalJobExtractionResult> {
  if (isIlmuMockEnabled()) {
    logIlmuMockUsage();
    const text = input.originalText?.trim() ?? "";
    const detectedUnit = detectPayUnitFromText(text);
    const amountMatch = text.match(/RM\s*(\d+(?:\.\d{1,2})?)/i);
    const parsedAmount = amountMatch ? Number(amountMatch[1]) : 13;
    const payUnit = detectedUnit ?? "HOURLY";
    const totalPayment =
      payUnit === "DAILY" || payUnit === "TOTAL" ? parsedAmount : null;
    const hourlyRate = payUnit === "HOURLY" ? parsedAmount : null;

    let venue = "Mid Valley Megamall";
    if (/klcc/i.test(text)) {
      venue = "Suria KLCC";
    } else if (/sunway/i.test(text)) {
      venue = "Sunway Pyramid Convention Centre";
    } else if (/sks/i.test(text)) {
      venue = "SKS City Mall";
    } else if (/mid\s*valley/i.test(text)) {
      venue = "Mid Valley Megamall";
    }

    const monthMap: Record<string, string> = {
      jan: "01",
      feb: "02",
      mar: "03",
      apr: "04",
      may: "05",
      jun: "06",
      jul: "07",
      aug: "08",
      sep: "09",
      oct: "10",
      nov: "11",
      dec: "12",
    };
    const rangeMatch = text.match(
      /\b(\d{1,2})\s*[-–]\s*(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/i
    );
    const refYear = input.referenceNowMyt.slice(0, 4) || "2026";
    let jobDate = getTomorrowMytDate(input.referenceNowMyt);
    let endDate: string | null = null;
    let jobDates: string[] = [];

    if (rangeMatch) {
      const mm = monthMap[rangeMatch[3].toLowerCase()];
      const d1 = rangeMatch[1].padStart(2, "0");
      const d2 = rangeMatch[2].padStart(2, "0");
      jobDate = `${refYear}-${mm}-${d1}`;
      endDate = `${refYear}-${mm}-${d2}`;
      const startNum = Number(rangeMatch[1]);
      const endNum = Number(rangeMatch[2]);
      if (endNum >= startNum && endNum - startNum < 14) {
        jobDates = Array.from(
          { length: endNum - startNum + 1 },
          (_, idx) => `${refYear}-${mm}-${String(startNum + idx).padStart(2, "0")}`
        );
      }
    }

    return externalJobExtractionSchema.parse({
      documentType: "EXTERNAL_JOB_COMMITMENT",
      jobTitle: "Event Crew",
      companyName: null,
      jobDate,
      endDate,
      jobDates,
      startTime: "10:00",
      endTime: rangeMatch ? "22:00" : "18:00",
      venue,
      address: null,
      hourlyRate,
      totalPayment,
      payUnit,
      currency: "MYR",
      dressCode: "Black T-shirt",
      reportingInstructions: "Report at main entrance 15 minutes early.",
      requiredSkills: ["Event Crew"],
      contactPerson: null,
      contactInformation: null,
      sourceLanguage: ["Manglish", "English"],
      commitmentStatus: "PENDING_CONFIRMATION",
      missingFields: [],
      ambiguities: [],
      confidence: 0.93,
      requiresUserConfirmation: true,
    });
  }

  const parts: IlmuContentPart[] = [];
  const contextHeader = `Reference current time (Asia/Kuala_Lumpur, MYT): ${input.referenceNowMyt}`;

  if (input.originalText?.trim()) {
    parts.push({
      type: "text",
      text: `${contextHeader}\n\nExtract the part-time shift details from this message:\n\n${input.originalText.trim()}`,
    });
  }

  if (input.imageBase64 && input.mimeType?.startsWith("image/")) {
    if (parts.length === 0) {
      parts.push({
        type: "text",
        text: `${contextHeader}\n\nExtract the part-time shift details from this chat screenshot.`,
      });
    }
    parts.push({
      type: "image_url",
      image_url: {
        url: `data:${input.mimeType};base64,${input.imageBase64}`,
      },
    });
  }

  if (parts.length === 0) {
    throw new IlmuServiceError(
      "VALIDATION_ERROR",
      "Provide a chat message or screenshot to extract shift details.",
      400
    );
  }

  const userContent =
    parts.length === 1 && parts[0].type === "text" ? parts[0].text : parts;

  return callIlmuJson({
    systemPrompt: EXTERNAL_JOB_SYSTEM_PROMPT,
    userContent,
    schema: externalJobExtractionSchema,
    timeoutMs: 15000,
  });
}

const SCHEDULE_CHANGE_SYSTEM_PROMPT = `You are the JomParttime Schedule Change Detection Assistant.

Compare a new incoming Malaysian chat message against the worker's existing CONFIRMED commitments.
Determine whether the message is rescheduling, cancelling, or modifying the venue/pay/instructions of one of the existing commitments.

Rules:
- Resolve relative dates using the provided Asia/Kuala_Lumpur (MYT) reference timestamp.
- Only set changeDetected: true if the message clearly refers to one of the existing commitments and changes at least one detail (or cancels it).
- Provide exact Old vs. New values and short quote evidence from the message.
- Never fabricate changes. If it is a brand new shift or unrelated, return changeDetected: false and changeType: "NO_CHANGE".
- Return ONLY valid JSON matching:
{
  "changeDetected": boolean,
  "matchedCommitmentId": string | null,
  "changedFields": [
    {
      "field": string,
      "oldValue": string | null,
      "newValue": string | null,
      "evidence": string | null
    }
  ],
  "changeType": "RESCHEDULE" | "CANCELLATION" | "VENUE_CHANGE" | "PAY_CHANGE" | "INSTRUCTION_CHANGE" | "NO_CHANGE" | "UNKNOWN",
  "confidence": number,
  "requiresConfirmation": true
}`;

export async function detectScheduleChangeWithIlmu(input: {
  newMessage: string;
  existingCommitments: ExistingCommitmentSummary[];
  referenceNowMyt: string;
}): Promise<ScheduleChangeDetectionResult> {
  if (isIlmuMockEnabled()) {
    logIlmuMockUsage();
    const msg = input.newMessage.trim();
    const hasKeywords =
      /(instead|change|tukar|11am|cancel|batal)/i.test(msg);

    if (input.existingCommitments.length > 0 && hasKeywords) {
      const target = input.existingCommitments[0];
      const isCancel = /(cancel|batal)/i.test(msg);

      return scheduleChangeDetectionSchema.parse({
        changeDetected: true,
        matchedCommitmentId: target.id,
        changedFields: isCancel
          ? [
              {
                field: "commitmentStatus",
                oldValue: "CONFIRMED",
                newValue: "CANCELLED",
                evidence: msg.slice(0, 120),
              },
            ]
          : [
              {
                field: "startTime",
                oldValue: "10:00",
                newValue: "11:00",
                evidence: msg.slice(0, 120),
              },
            ],
        changeType: isCancel ? "CANCELLATION" : "RESCHEDULE",
        confidence: 0.92,
        requiresConfirmation: true,
      });
    }

    return scheduleChangeDetectionSchema.parse({
      changeDetected: false,
      matchedCommitmentId: null,
      changedFields: [],
      changeType: "NO_CHANGE",
      confidence: 1,
      requiresConfirmation: true,
    });
  }

  if (!input.newMessage.trim() || input.existingCommitments.length === 0) {
    return {
      changeDetected: false,
      matchedCommitmentId: null,
      changedFields: [],
      changeType: "NO_CHANGE",
      confidence: 1,
      requiresConfirmation: true,
    };
  }

  const userPrompt = [
    `Reference current time (Asia/Kuala_Lumpur, MYT): ${input.referenceNowMyt}`,
    `Existing CONFIRMED commitments (JSON):`,
    JSON.stringify(input.existingCommitments),
    ``,
    `New incoming message:`,
    input.newMessage.trim(),
  ].join("\n");

  return callIlmuJson({
    systemPrompt: SCHEDULE_CHANGE_SYSTEM_PROMPT,
    userContent: userPrompt,
    schema: scheduleChangeDetectionSchema,
    timeoutMs: 15000,
  });
}
