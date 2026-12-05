import "server-only";
import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { AuthError } from "@/backend/auth/session";
import { prisma } from "@/backend/db/prisma";
import {
  detectScheduleChangeWithIlmu,
  extractExternalJobWithIlmu,
  IlmuServiceError,
} from "@/backend/services/ilmu.service";
import { hasTimeOverlap } from "@/shared/lib/calendar-math";
import { expandExtractedJobDates } from "@/shared/lib/capture-dates";
import { MALAYSIA_TIMEZONE } from "@/shared/constants";
import {
  buildMytShiftRange,
  type CreateCaptureInput,
  type EditableCaptureFields,
  type ExistingCommitmentSummary,
  type ExternalJobExtractionResult,
  type JobCaptureDto,
  type ScheduleChangeDetectionResult,
  type ScheduleConflictItem,
} from "@/shared/validations/capture";

export function getMytReferenceTimestamp(date = new Date()): string {
  const formatted = new Intl.DateTimeFormat("sv-SE", {
    timeZone: MALAYSIA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);

  return `${formatted.replace(" ", "T")}+08:00`;
}

async function getWorkerProfileIdOrThrow(userId: string): Promise<string> {
  const worker = await prisma.workerProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!worker) {
    throw new AuthError("FORBIDDEN", "Worker profile not found.", 403);
  }

  return worker.id;
}

function toJobCaptureDto(record: {
  id: string;
  workerId: string;
  source: "WHATSAPP" | "TELEGRAM" | "OTHER";
  originalText: string | null;
  sourceImageUrl: string | null;
  extractedData: Prisma.JsonValue;
  commitmentStatus:
    | "PENDING_CONFIRMATION"
    | "CONFIRMED"
    | "CONFLICTED"
    | "CANCELLED"
    | "COMPLETED";
  matchedApplicationId: string | null;
  jobTitle: string | null;
  companyName: string | null;
  venue: string | null;
  startAt: Date | null;
  endAt: Date | null;
  hourlyRate: Prisma.Decimal | null;
  dressCode: string | null;
  reportingInstructions: string | null;
  createdAt: Date;
  updatedAt: Date;
}): JobCaptureDto {
  return {
    id: record.id,
    workerId: record.workerId,
    source: record.source,
    originalText: record.originalText,
    sourceImageUrl: record.sourceImageUrl,
    extractedData:
      (record.extractedData as Record<string, unknown> | null) ?? {},
    commitmentStatus: record.commitmentStatus,
    matchedApplicationId: record.matchedApplicationId,
    jobTitle: record.jobTitle,
    companyName: record.companyName,
    venue: record.venue,
    startAt: record.startAt ? record.startAt.toISOString() : null,
    endAt: record.endAt ? record.endAt.toISOString() : null,
    hourlyRate: record.hourlyRate ? Number(record.hourlyRate) : null,
    dressCode: record.dressCode,
    reportingInstructions: record.reportingInstructions,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function resolveStartEndFromFields(fields: EditableCaptureFields): {
  startAt: Date | null;
  endAt: Date | null;
} {
  if (!fields.jobDate || !fields.startTime || !fields.endTime) {
    return { startAt: null, endAt: null };
  }

  const { startAt, endAt } = buildMytShiftRange(
    fields.jobDate,
    fields.startTime,
    fields.endTime
  );

  if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
    throw new AuthError("VALIDATION_ERROR", "Invalid shift date or time.", 400);
  }

  if (endAt <= startAt) {
    throw new AuthError(
      "VALIDATION_ERROR",
      "End time cannot be the same as start time.",
      400
    );
  }

  return { startAt, endAt };
}

export async function detectCaptureConflicts(
  workerId: string,
  startAt: Date,
  endAt: Date,
  excludeCaptureId?: string
): Promise<ScheduleConflictItem[]> {
  const [acceptedApps, confirmedCaptures] = await Promise.all([
    prisma.application.findMany({
      where: {
        workerId,
        status: "ACCEPTED",
        job: {
          startAt: { lt: endAt },
          endAt: { gt: startAt },
        },
      },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            venue: true,
            startAt: true,
            endAt: true,
          },
        },
      },
    }),
    prisma.jobCapture.findMany({
      where: {
        workerId,
        commitmentStatus: "CONFIRMED",
        ...(excludeCaptureId ? { id: { not: excludeCaptureId } } : {}),
        startAt: { not: null, lt: endAt },
        endAt: { not: null, gt: startAt },
      },
      select: {
        id: true,
        jobTitle: true,
        venue: true,
        startAt: true,
        endAt: true,
        commitmentStatus: true,
      },
    }),
  ]);

  const conflicts: ScheduleConflictItem[] = [];

  for (const app of acceptedApps) {
    conflicts.push({
      id: app.id,
      source: "MARKETPLACE",
      title: app.job.title,
      venue: app.job.venue,
      startAt: app.job.startAt.toISOString(),
      endAt: app.job.endAt.toISOString(),
      status: app.status,
    });
  }

  for (const cap of confirmedCaptures) {
    if (cap.startAt && cap.endAt) {
      conflicts.push({
        id: cap.id,
        source: "EXTERNAL_CHAT",
        title: cap.jobTitle ?? "External Shift",
        venue: cap.venue,
        startAt: cap.startAt.toISOString(),
        endAt: cap.endAt.toISOString(),
        status: cap.commitmentStatus,
      });
    }
  }

  return conflicts;
}

async function getConfirmedCommitmentSummaries(
  workerId: string
): Promise<ExistingCommitmentSummary[]> {
  const captures = await prisma.jobCapture.findMany({
    where: {
      workerId,
      commitmentStatus: "CONFIRMED",
    },
    orderBy: { startAt: "asc" },
    take: 25,
  });

  return captures.map((cap) => ({
    id: cap.id,
    title: cap.jobTitle,
    companyName: cap.companyName,
    venue: cap.venue,
    startAt: cap.startAt ? cap.startAt.toISOString() : null,
    endAt: cap.endAt ? cap.endAt.toISOString() : null,
    hourlyRate: cap.hourlyRate ? Number(cap.hourlyRate) : null,
    dressCode: cap.dressCode,
    reportingInstructions: cap.reportingInstructions,
  }));
}

export async function listWorkerCaptures(
  userId: string,
  workerProfileId?: string
): Promise<JobCaptureDto[]> {
  const workerId = workerProfileId ?? (await getWorkerProfileIdOrThrow(userId));
  const captures = await prisma.jobCapture.findMany({
    where: { workerId },
    orderBy: { createdAt: "desc" },
  });

  return captures.map(toJobCaptureDto);
}

export async function getWorkerCapture(
  userId: string,
  captureId: string
): Promise<JobCaptureDto> {
  const workerId = await getWorkerProfileIdOrThrow(userId);
  const capture = await prisma.jobCapture.findUnique({
    where: { id: captureId },
  });

  if (!capture) {
    throw new AuthError("NOT_FOUND", "Job capture not found.", 404);
  }
  if (capture.workerId !== workerId) {
    throw new AuthError("FORBIDDEN", "You do not own this job capture.", 403);
  }

  return toJobCaptureDto(capture);
}

export async function createCapturesBatch(
  userId: string,
  input: CreateCaptureInput
): Promise<JobCaptureDto[]> {
  const workerId = await getWorkerProfileIdOrThrow(userId);
  const dates = expandExtractedJobDates({
    jobDate: input.jobDate ?? null,
    endDate: input.endDate ?? null,
    jobDates: input.jobDates ?? [],
  });

  const targetDates = dates.length > 0 ? dates : [null];
  const batchId = targetDates.length > 1 ? crypto.randomUUID() : undefined;
  const createdList: JobCaptureDto[] = [];

  for (const dateStr of targetDates) {
    const { startAt, endAt } = dateStr
      ? resolveStartEndFromFields({
          ...input,
          jobDate: dateStr,
        })
      : { startAt: null, endAt: null };

    const perDayExtractedData = {
      ...(batchId ? { batchId } : {}),
      ...(dateStr ? { capturedDate: dateStr } : {}),
    } as unknown as Prisma.InputJsonValue;

    const created = await prisma.jobCapture.create({
      data: {
        workerId,
        source: input.source,
        originalText: input.originalText ?? null,
        extractedData: perDayExtractedData,
        commitmentStatus: "PENDING_CONFIRMATION",
        jobTitle: input.jobTitle ?? null,
        companyName: input.companyName ?? null,
        venue: input.venue ?? null,
        startAt,
        endAt,
        hourlyRate:
          input.hourlyRate !== undefined && input.hourlyRate !== null
            ? new Prisma.Decimal(input.hourlyRate)
            : null,
        dressCode: input.dressCode ?? null,
        reportingInstructions: input.reportingInstructions ?? null,
      },
    });

    createdList.push(toJobCaptureDto(created));
  }

  return createdList;
}

export async function createCapture(
  userId: string,
  input: CreateCaptureInput
): Promise<JobCaptureDto> {
  const [first] = await createCapturesBatch(userId, input);
  return first;
}

export async function runCaptureExtraction(
  userId: string,
  captureId: string
): Promise<{
  capture: JobCaptureDto;
  extraction: ExternalJobExtractionResult;
  scheduleChange: ScheduleChangeDetectionResult;
  conflicts: ScheduleConflictItem[];
}> {
  const workerId = await getWorkerProfileIdOrThrow(userId);
  const existing = await prisma.jobCapture.findUnique({
    where: { id: captureId },
  });

  if (!existing) {
    throw new AuthError("NOT_FOUND", "Job capture not found.", 404);
  }
  if (existing.workerId !== workerId) {
    throw new AuthError("FORBIDDEN", "You do not own this job capture.", 403);
  }

  const referenceNowMyt = getMytReferenceTimestamp();
  const extraction = await extractExternalJobWithIlmu({
    originalText: existing.originalText ?? undefined,
    referenceNowMyt,
  });

  const confirmedSummaries = await getConfirmedCommitmentSummaries(workerId);
  const scheduleChange = existing.originalText
    ? await detectScheduleChangeWithIlmu({
        newMessage: existing.originalText,
        existingCommitments: confirmedSummaries,
        referenceNowMyt,
      }).catch(() => ({
        changeDetected: false,
        matchedCommitmentId: null,
        changedFields: [],
        changeType: "NO_CHANGE" as const,
        confidence: 0,
        requiresConfirmation: true,
      }))
    : {
        changeDetected: false,
        matchedCommitmentId: null,
        changedFields: [],
        changeType: "NO_CHANGE" as const,
        confidence: 0,
        requiresConfirmation: true,
      };

  const { startAt, endAt } =
    extraction.jobDate && extraction.startTime && extraction.endTime
      ? resolveStartEndFromFields({
          jobDate: extraction.jobDate,
          startTime: extraction.startTime,
          endTime: extraction.endTime,
        })
      : { startAt: null, endAt: null };

  const conflicts =
    startAt && endAt
      ? await detectCaptureConflicts(workerId, startAt, endAt, existing.id)
      : [];

  const updated = await prisma.jobCapture.update({
    where: { id: existing.id },
    data: {
      extractedData: extraction as unknown as Prisma.InputJsonValue,
      jobTitle: extraction.jobTitle,
      companyName: extraction.companyName,
      venue: extraction.venue,
      startAt,
      endAt,
      hourlyRate:
        extraction.hourlyRate !== null
          ? new Prisma.Decimal(extraction.hourlyRate)
          : null,
      dressCode: extraction.dressCode,
      reportingInstructions: extraction.reportingInstructions,
      // Always remain PENDING_CONFIRMATION until explicit worker confirmation
      commitmentStatus: "PENDING_CONFIRMATION",
    },
  });

  return {
    capture: toJobCaptureDto(updated),
    extraction,
    scheduleChange,
    conflicts,
  };
}

export async function extractDirectJobPreview(
  userId: string,
  payload: {
    originalText?: string | null;
    imageBase64?: string;
    mimeType?: string;
  }
): Promise<{
  extraction: ExternalJobExtractionResult;
  scheduleChange: ScheduleChangeDetectionResult;
  conflicts: ScheduleConflictItem[];
}> {
  const workerId = await getWorkerProfileIdOrThrow(userId);
  const referenceNowMyt = getMytReferenceTimestamp();

  const extraction = await extractExternalJobWithIlmu({
    originalText: payload.originalText ?? undefined,
    imageBase64: payload.imageBase64,
    mimeType: payload.mimeType,
    referenceNowMyt,
  });

  const confirmedSummaries = await getConfirmedCommitmentSummaries(workerId);
  const scheduleChange = payload.originalText?.trim()
    ? await detectScheduleChangeWithIlmu({
        newMessage: payload.originalText.trim(),
        existingCommitments: confirmedSummaries,
        referenceNowMyt,
      }).catch(() => ({
        changeDetected: false,
        matchedCommitmentId: null,
        changedFields: [],
        changeType: "NO_CHANGE" as const,
        confidence: 0,
        requiresConfirmation: true,
      }))
    : {
        changeDetected: false,
        matchedCommitmentId: null,
        changedFields: [],
        changeType: "NO_CHANGE" as const,
        confidence: 0,
        requiresConfirmation: true,
      };

  const conflicts: ScheduleConflictItem[] = [];
  const dates = expandExtractedJobDates(extraction);
  if (dates.length > 0 && extraction.startTime && extraction.endTime) {
    for (const dateStr of dates) {
      const { startAt, endAt } = buildMytShiftRange(
        dateStr,
        extraction.startTime,
        extraction.endTime
      );
      if (endAt > startAt) {
        const dayConflicts = await detectCaptureConflicts(
          workerId,
          startAt,
          endAt
        );
        conflicts.push(...dayConflicts);
      }
    }
  }

  return { extraction, scheduleChange, conflicts };
}

export async function detectDirectScheduleChange(
  userId: string,
  newMessage: string
): Promise<ScheduleChangeDetectionResult> {
  const workerId = await getWorkerProfileIdOrThrow(userId);
  const confirmedSummaries = await getConfirmedCommitmentSummaries(workerId);
  return detectScheduleChangeWithIlmu({
    newMessage,
    existingCommitments: confirmedSummaries,
    referenceNowMyt: getMytReferenceTimestamp(),
  });
}

export async function updateCapture(
  userId: string,
  captureId: string,
  input: EditableCaptureFields
): Promise<JobCaptureDto> {
  const workerId = await getWorkerProfileIdOrThrow(userId);
  const existing = await prisma.jobCapture.findUnique({
    where: { id: captureId },
  });

  if (!existing) {
    throw new AuthError("NOT_FOUND", "Job capture not found.", 404);
  }
  if (existing.workerId !== workerId) {
    throw new AuthError("FORBIDDEN", "You do not own this job capture.", 403);
  }

  const { startAt, endAt } =
    input.jobDate && input.startTime && input.endTime
      ? resolveStartEndFromFields(input)
      : { startAt: existing.startAt, endAt: existing.endAt };

  const updated = await prisma.jobCapture.update({
    where: { id: captureId },
    data: {
      ...(input.jobTitle !== undefined ? { jobTitle: input.jobTitle } : {}),
      ...(input.companyName !== undefined
        ? { companyName: input.companyName }
        : {}),
      ...(input.venue !== undefined ? { venue: input.venue } : {}),
      startAt,
      endAt,
      ...(input.hourlyRate !== undefined
        ? {
            hourlyRate:
              input.hourlyRate !== null
                ? new Prisma.Decimal(input.hourlyRate)
                : null,
          }
        : {}),
      ...(input.dressCode !== undefined ? { dressCode: input.dressCode } : {}),
      ...(input.reportingInstructions !== undefined
        ? { reportingInstructions: input.reportingInstructions }
        : {}),
    },
  });

  return toJobCaptureDto(updated);
}

export async function confirmCapture(
  userId: string,
  captureId: string,
  editedFields?: EditableCaptureFields,
  excludeBatchIds: string[] = []
): Promise<{
  capture: JobCaptureDto;
  conflicts: ScheduleConflictItem[];
  autoDeclined: Array<{ id: string; title: string }>;
  autoDeclinedIds: string[];
}> {
  const workerId = await getWorkerProfileIdOrThrow(userId);
  const existing = await prisma.jobCapture.findUnique({
    where: { id: captureId },
  });

  if (!existing) {
    throw new AuthError("NOT_FOUND", "Job capture not found.", 404);
  }
  if (existing.workerId !== workerId) {
    throw new AuthError("FORBIDDEN", "You do not own this job capture.", 403);
  }

  const resolvedTimes =
    editedFields?.jobDate && editedFields?.startTime && editedFields?.endTime
      ? resolveStartEndFromFields(editedFields)
      : { startAt: existing.startAt, endAt: existing.endAt };

  if (!resolvedTimes.startAt || !resolvedTimes.endAt) {
    throw new AuthError(
      "VALIDATION_ERROR",
      "Please enter date, start time, and end time before confirming to your calendar.",
      400
    );
  }

  if (resolvedTimes.endAt <= resolvedTimes.startAt) {
    throw new AuthError(
      "VALIDATION_ERROR",
      "End time must be after start time.",
      400
    );
  }

  const conflicts = await detectCaptureConflicts(
    workerId,
    resolvedTimes.startAt,
    resolvedTimes.endAt,
    captureId
  );

  const nextStatus = conflicts.length > 0 ? "CONFLICTED" : "CONFIRMED";

  const updated = await prisma.jobCapture.update({
    where: { id: captureId },
    data: {
      ...(editedFields?.jobTitle !== undefined
        ? { jobTitle: editedFields.jobTitle }
        : {}),
      ...(editedFields?.companyName !== undefined
        ? { companyName: editedFields.companyName }
        : {}),
      ...(editedFields?.venue !== undefined
        ? { venue: editedFields.venue }
        : {}),
      startAt: resolvedTimes.startAt,
      endAt: resolvedTimes.endAt,
      ...(editedFields?.hourlyRate !== undefined
        ? {
            hourlyRate:
              editedFields.hourlyRate !== null
                ? new Prisma.Decimal(editedFields.hourlyRate)
                : null,
          }
        : {}),
      ...(editedFields?.dressCode !== undefined
        ? { dressCode: editedFields.dressCode }
        : {}),
      ...(editedFields?.reportingInstructions !== undefined
        ? { reportingInstructions: editedFields.reportingInstructions }
        : {}),
      commitmentStatus: nextStatus,
    },
  });

  // Rule 1 & Rule 2: Mutual exclusion for overlapping external captures
  const autoDeclined: Array<{ id: string; title: string }> = [];
  if (nextStatus === "CONFIRMED") {
    const excludedIds = Array.from(new Set([captureId, ...excludeBatchIds]));
    const overlappingPending = await prisma.jobCapture.findMany({
      where: {
        workerId,
        id: { notIn: excludedIds },
        commitmentStatus: { in: ["PENDING_CONFIRMATION", "CONFLICTED"] },
        startAt: { not: null, lt: resolvedTimes.endAt },
        endAt: { not: null, gt: resolvedTimes.startAt },
      },
      select: { id: true, jobTitle: true },
    });

    if (overlappingPending.length > 0) {
      const declineIds = overlappingPending.map((item) => item.id);
      await prisma.jobCapture.updateMany({
        where: {
          workerId,
          id: { in: declineIds },
        },
        data: { commitmentStatus: "CANCELLED" },
      });

      for (const item of overlappingPending) {
        autoDeclined.push({
          id: item.id,
          title: item.jobTitle ?? "Untitled Shift",
        });
      }
    }
  }

  return {
    capture: toJobCaptureDto(updated),
    conflicts,
    autoDeclined,
    autoDeclinedIds: autoDeclined.map((item) => item.id),
  };
}

export async function cancelCapture(
  userId: string,
  captureId: string
): Promise<JobCaptureDto> {
  const workerId = await getWorkerProfileIdOrThrow(userId);
  const existing = await prisma.jobCapture.findUnique({
    where: { id: captureId },
  });

  if (!existing) {
    throw new AuthError("NOT_FOUND", "Job capture not found.", 404);
  }
  if (existing.workerId !== workerId) {
    throw new AuthError("FORBIDDEN", "You do not own this job capture.", 403);
  }

  const updated = await prisma.jobCapture.update({
    where: { id: captureId },
    data: { commitmentStatus: "CANCELLED" },
  });

  return toJobCaptureDto(updated);
}

export async function applyScheduleChange(
  userId: string,
  targetCaptureId: string,
  updates: EditableCaptureFields,
  cancelCommitment = false
): Promise<{
  capture: JobCaptureDto;
  conflicts: ScheduleConflictItem[];
}> {
  if (cancelCommitment) {
    const cancelled = await cancelCapture(userId, targetCaptureId);
    return { capture: cancelled, conflicts: [] };
  }

  return confirmCapture(userId, targetCaptureId, updates);
}

function formatDateInMyt(date: Date): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: MALAYSIA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

async function getOwnedBatchCaptures(workerId: string, ids: string[]) {
  const uniqueIds = Array.from(new Set(ids));
  const found = await prisma.jobCapture.findMany({
    where: { id: { in: uniqueIds } },
    orderBy: { startAt: "asc" },
  });

  if (found.length !== uniqueIds.length) {
    throw new AuthError(
      "NOT_FOUND",
      "One or more job captures were not found.",
      404
    );
  }

  for (const item of found) {
    if (item.workerId !== workerId) {
      throw new AuthError(
        "FORBIDDEN",
        "You do not own one or more selected captures.",
        403
      );
    }
  }

  return found;
}

export async function batchConfirmCaptures(
  userId: string,
  ids: string[]
): Promise<{
  captures: JobCaptureDto[];
  conflicts: ScheduleConflictItem[];
  autoDeclined: Array<{ id: string; title: string }>;
  autoDeclinedIds: string[];
}> {
  const workerId = await getWorkerProfileIdOrThrow(userId);
  const owned = await getOwnedBatchCaptures(workerId, ids);
  const ownedIds = owned.map((c) => c.id);

  for (const item of owned) {
    if (!item.startAt || !item.endAt) {
      throw new AuthError(
        "VALIDATION_ERROR",
        "Please enter date, start time, and end time before confirming to your calendar.",
        400
      );
    }
    if (item.endAt <= item.startAt) {
      throw new AuthError(
        "VALIDATION_ERROR",
        "End time cannot be the same as start time.",
        400
      );
    }
  }

  const minStart = new Date(
    Math.min(...owned.map((item) => item.startAt!.getTime()))
  );
  const maxEnd = new Date(
    Math.max(...owned.map((item) => item.endAt!.getTime()))
  );

  // Fetch all potentially overlapping shifts ONCE instead of per-day
  const [acceptedApps, confirmedCaptures, otherPendingCaptures] =
    await Promise.all([
      prisma.application.findMany({
        where: {
          workerId,
          status: "ACCEPTED",
          job: { startAt: { lt: maxEnd }, endAt: { gt: minStart } },
        },
        select: {
          id: true,
          status: true,
          job: {
            select: {
              id: true,
              title: true,
              venue: true,
              startAt: true,
              endAt: true,
            },
          },
        },
      }),
      prisma.jobCapture.findMany({
        where: {
          workerId,
          commitmentStatus: "CONFIRMED",
          id: { notIn: ownedIds },
          startAt: { not: null, lt: maxEnd },
          endAt: { not: null, gt: minStart },
        },
        select: {
          id: true,
          jobTitle: true,
          venue: true,
          startAt: true,
          endAt: true,
          commitmentStatus: true,
        },
      }),
      prisma.jobCapture.findMany({
        where: {
          workerId,
          id: { notIn: ownedIds },
          commitmentStatus: { in: ["PENDING_CONFIRMATION", "CONFLICTED"] },
          startAt: { not: null, lt: maxEnd },
          endAt: { not: null, gt: minStart },
        },
        select: {
          id: true,
          jobTitle: true,
          startAt: true,
          endAt: true,
        },
      }),
    ]);

  const allConflicts: ScheduleConflictItem[] = [];
  const autoDeclinedMap = new Map<string, string>();
  const txOps: Prisma.PrismaPromise<unknown>[] = [];

  for (const item of owned) {
    const startAt = item.startAt!;
    const endAt = item.endAt!;
    const dayConflicts: ScheduleConflictItem[] = [];

    for (const app of acceptedApps) {
      if (hasTimeOverlap(startAt, endAt, app.job.startAt, app.job.endAt)) {
        dayConflicts.push({
          id: app.id,
          source: "MARKETPLACE",
          title: app.job.title,
          venue: app.job.venue,
          startAt: app.job.startAt.toISOString(),
          endAt: app.job.endAt.toISOString(),
          status: app.status,
        });
      }
    }

    for (const cap of confirmedCaptures) {
      if (cap.startAt && cap.endAt && hasTimeOverlap(startAt, endAt, cap.startAt, cap.endAt)) {
        dayConflicts.push({
          id: cap.id,
          source: "EXTERNAL_CHAT",
          title: cap.jobTitle ?? "External Shift",
          venue: cap.venue,
          startAt: cap.startAt.toISOString(),
          endAt: cap.endAt.toISOString(),
          status: cap.commitmentStatus,
        });
      }
    }

    allConflicts.push(...dayConflicts);
    const nextStatus = dayConflicts.length > 0 ? "CONFLICTED" : "CONFIRMED";

    if (nextStatus === "CONFIRMED") {
      for (const pending of otherPendingCaptures) {
        if (
          pending.startAt &&
          pending.endAt &&
          hasTimeOverlap(startAt, endAt, pending.startAt, pending.endAt)
        ) {
          autoDeclinedMap.set(pending.id, pending.jobTitle ?? "Untitled Shift");
        }
      }
    }

    txOps.push(
      prisma.jobCapture.update({
        where: { id: item.id },
        data: { commitmentStatus: nextStatus },
      })
    );
  }

  const declineIds = Array.from(autoDeclinedMap.keys());
  if (declineIds.length > 0) {
    txOps.push(
      prisma.jobCapture.updateMany({
        where: { workerId, id: { in: declineIds } },
        data: { commitmentStatus: "CANCELLED" },
      })
    );
  }

  const txResults = await prisma.$transaction(txOps);
  const updatedList = txResults
    .slice(0, owned.length)
    .map((row) =>
      toJobCaptureDto(row as Parameters<typeof toJobCaptureDto>[0])
    );

  const autoDeclined = Array.from(autoDeclinedMap.entries()).map(
    ([id, title]) => ({ id, title })
  );

  return {
    captures: updatedList,
    conflicts: allConflicts,
    autoDeclined,
    autoDeclinedIds: declineIds,
  };
}

export async function batchCancelCaptures(
  userId: string,
  ids: string[]
): Promise<{ captures: JobCaptureDto[] }> {
  const workerId = await getWorkerProfileIdOrThrow(userId);
  const owned = await getOwnedBatchCaptures(workerId, ids);

  await prisma.jobCapture.updateMany({
    where: {
      id: { in: owned.map((c) => c.id) },
      workerId,
    },
    data: { commitmentStatus: "CANCELLED" },
  });

  const refreshed = await prisma.jobCapture.findMany({
    where: { id: { in: owned.map((c) => c.id) } },
    orderBy: { startAt: "asc" },
  });

  return { captures: refreshed.map(toJobCaptureDto) };
}

export async function batchUpdateCaptures(
  userId: string,
  ids: string[],
  fields: EditableCaptureFields,
  confirmAfter = false
): Promise<{
  captures: JobCaptureDto[];
  conflicts: ScheduleConflictItem[];
  autoDeclined: Array<{ id: string; title: string }>;
  autoDeclinedIds: string[];
}> {
  const workerId = await getWorkerProfileIdOrThrow(userId);
  const owned = await getOwnedBatchCaptures(workerId, ids);
  const ownedIds = owned.map((c) => c.id);

  const resolvedRows = owned.map((item) => {
    const targetDateStr =
      owned.length === 1 && fields.jobDate
        ? fields.jobDate
        : item.startAt
          ? formatDateInMyt(item.startAt)
          : fields.jobDate ?? null;

    let nextStartAt = item.startAt;
    let nextEndAt = item.endAt;

    if (targetDateStr && fields.startTime && fields.endTime) {
      const resolved = resolveStartEndFromFields({
        jobDate: targetDateStr,
        startTime: fields.startTime,
        endTime: fields.endTime,
      });
      nextStartAt = resolved.startAt;
      nextEndAt = resolved.endAt;
    } else if (owned.length === 1 && fields.jobDate && item.startAt && item.endAt) {
      const startTimeStr = new Intl.DateTimeFormat("sv-SE", {
        timeZone: MALAYSIA_TIMEZONE,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(item.startAt);
      const endTimeStr = new Intl.DateTimeFormat("sv-SE", {
        timeZone: MALAYSIA_TIMEZONE,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(item.endAt);
      const resolved = resolveStartEndFromFields({
        jobDate: fields.jobDate,
        startTime: startTimeStr,
        endTime: endTimeStr,
      });
      nextStartAt = resolved.startAt;
      nextEndAt = resolved.endAt;
    }

    if (confirmAfter && (!nextStartAt || !nextEndAt || nextEndAt <= nextStartAt)) {
      throw new AuthError(
        "VALIDATION_ERROR",
        "Please enter valid date, start time, and end time before confirming.",
        400
      );
    }

    return { item, nextStartAt, nextEndAt };
  });

  if (!confirmAfter) {
    const txResults = await prisma.$transaction(
      resolvedRows.map(({ item, nextStartAt, nextEndAt }) =>
        prisma.jobCapture.update({
          where: { id: item.id },
          data: {
            ...(fields.jobTitle !== undefined ? { jobTitle: fields.jobTitle } : {}),
            ...(fields.companyName !== undefined
              ? { companyName: fields.companyName }
              : {}),
            ...(fields.venue !== undefined ? { venue: fields.venue } : {}),
            startAt: nextStartAt,
            endAt: nextEndAt,
            ...(fields.hourlyRate !== undefined
              ? {
                  hourlyRate:
                    fields.hourlyRate !== null
                      ? new Prisma.Decimal(fields.hourlyRate)
                      : null,
                }
              : {}),
            ...(fields.dressCode !== undefined
              ? { dressCode: fields.dressCode }
              : {}),
            ...(fields.reportingInstructions !== undefined
              ? { reportingInstructions: fields.reportingInstructions }
              : {}),
          },
        })
      )
    );
    return {
      captures: txResults.map(toJobCaptureDto),
      conflicts: [],
      autoDeclined: [],
      autoDeclinedIds: [],
    };
  }

  const minStart = new Date(
    Math.min(...resolvedRows.map((r) => r.nextStartAt!.getTime()))
  );
  const maxEnd = new Date(
    Math.max(...resolvedRows.map((r) => r.nextEndAt!.getTime()))
  );

  const [acceptedApps, confirmedCaptures, otherPendingCaptures] =
    await Promise.all([
      prisma.application.findMany({
        where: {
          workerId,
          status: "ACCEPTED",
          job: { startAt: { lt: maxEnd }, endAt: { gt: minStart } },
        },
        select: {
          id: true,
          status: true,
          job: {
            select: {
              id: true,
              title: true,
              venue: true,
              startAt: true,
              endAt: true,
            },
          },
        },
      }),
      prisma.jobCapture.findMany({
        where: {
          workerId,
          commitmentStatus: "CONFIRMED",
          id: { notIn: ownedIds },
          startAt: { not: null, lt: maxEnd },
          endAt: { not: null, gt: minStart },
        },
        select: {
          id: true,
          jobTitle: true,
          venue: true,
          startAt: true,
          endAt: true,
          commitmentStatus: true,
        },
      }),
      prisma.jobCapture.findMany({
        where: {
          workerId,
          id: { notIn: ownedIds },
          commitmentStatus: { in: ["PENDING_CONFIRMATION", "CONFLICTED"] },
          startAt: { not: null, lt: maxEnd },
          endAt: { not: null, gt: minStart },
        },
        select: {
          id: true,
          jobTitle: true,
          startAt: true,
          endAt: true,
        },
      }),
    ]);

  const allConflicts: ScheduleConflictItem[] = [];
  const autoDeclinedMap = new Map<string, string>();
  const txOps: Prisma.PrismaPromise<unknown>[] = [];

  for (const { item, nextStartAt, nextEndAt } of resolvedRows) {
    const startAt = nextStartAt!;
    const endAt = nextEndAt!;
    const dayConflicts: ScheduleConflictItem[] = [];

    for (const app of acceptedApps) {
      if (hasTimeOverlap(startAt, endAt, app.job.startAt, app.job.endAt)) {
        dayConflicts.push({
          id: app.id,
          source: "MARKETPLACE",
          title: app.job.title,
          venue: app.job.venue,
          startAt: app.job.startAt.toISOString(),
          endAt: app.job.endAt.toISOString(),
          status: app.status,
        });
      }
    }

    for (const cap of confirmedCaptures) {
      if (cap.startAt && cap.endAt && hasTimeOverlap(startAt, endAt, cap.startAt, cap.endAt)) {
        dayConflicts.push({
          id: cap.id,
          source: "EXTERNAL_CHAT",
          title: cap.jobTitle ?? "External Shift",
          venue: cap.venue,
          startAt: cap.startAt.toISOString(),
          endAt: cap.endAt.toISOString(),
          status: cap.commitmentStatus,
        });
      }
    }

    allConflicts.push(...dayConflicts);
    const nextStatus = dayConflicts.length > 0 ? "CONFLICTED" : "CONFIRMED";

    if (nextStatus === "CONFIRMED") {
      for (const pending of otherPendingCaptures) {
        if (
          pending.startAt &&
          pending.endAt &&
          hasTimeOverlap(startAt, endAt, pending.startAt, pending.endAt)
        ) {
          autoDeclinedMap.set(pending.id, pending.jobTitle ?? "Untitled Shift");
        }
      }
    }

    txOps.push(
      prisma.jobCapture.update({
        where: { id: item.id },
        data: {
          ...(fields.jobTitle !== undefined ? { jobTitle: fields.jobTitle } : {}),
          ...(fields.companyName !== undefined
            ? { companyName: fields.companyName }
            : {}),
          ...(fields.venue !== undefined ? { venue: fields.venue } : {}),
          startAt,
          endAt,
          ...(fields.hourlyRate !== undefined
            ? {
                hourlyRate:
                  fields.hourlyRate !== null
                    ? new Prisma.Decimal(fields.hourlyRate)
                    : null,
              }
            : {}),
          ...(fields.dressCode !== undefined
            ? { dressCode: fields.dressCode }
            : {}),
          ...(fields.reportingInstructions !== undefined
            ? { reportingInstructions: fields.reportingInstructions }
            : {}),
          commitmentStatus: nextStatus,
        },
      })
    );
  }

  const declineIds = Array.from(autoDeclinedMap.keys());
  if (declineIds.length > 0) {
    txOps.push(
      prisma.jobCapture.updateMany({
        where: { workerId, id: { in: declineIds } },
        data: { commitmentStatus: "CANCELLED" },
      })
    );
  }

  const txResults = await prisma.$transaction(txOps);
  const updatedList = txResults
    .slice(0, resolvedRows.length)
    .map((row) =>
      toJobCaptureDto(row as Parameters<typeof toJobCaptureDto>[0])
    );

  const autoDeclined = Array.from(autoDeclinedMap.entries()).map(
    ([id, title]) => ({ id, title })
  );

  return {
    captures: updatedList,
    conflicts: allConflicts,
    autoDeclined,
    autoDeclinedIds: declineIds,
  };
}

export { IlmuServiceError };
