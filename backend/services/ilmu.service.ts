import "server-only";
import type { z } from "zod";
import {
  comCardExtractionSchema,
  type ComCardExtractionResult,
} from "@/shared/validations/profile";

export type IlmuContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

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

export async function callIlmuJson<T>({
  systemPrompt,
  userContent,
  schema,
  timeoutMs = 15000,
}: {
  systemPrompt: string;
  userContent: string | IlmuContentPart[];
  schema: z.ZodType<T>;
  timeoutMs?: number;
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
        "ILMU AI is temporarily unavailable. You can enter your details manually.",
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
        "ILMU AI timed out after 15 seconds. Please enter your details manually.",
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
