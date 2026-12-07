import "server-only";
import { Prisma } from "@prisma/client";
import { AuthError, type CurrentUser } from "@/backend/auth/session";
import { assertEmployerProfile, assertWorkerProfile } from "@/backend/auth/permissions";
import { prisma } from "@/backend/db/prisma";
import { detectConflicts } from "@/backend/services/calendar.service";
import { createSignedFileUrls } from "@/backend/supabase/storage";
import { MALAYSIA_TIMEZONE, STORAGE_BUCKETS } from "@/shared/constants";
import { hasBufferGapWarning, hasTimeOverlap } from "@/shared/lib/calendar-math";
import {
  buildWhatsAppUrl,
  canEmployerDecide,
  canRequestCancellation,
  canRespondToCancelRequest,
  canTransitionJobStatus,
  canWorkerWithdraw,
  getApplyBlockReason,
  getMytDayRange,
  resolveCancellationDecision,
  type JobStatusValue,
} from "@/shared/lib/job-rules";
import { buildMytDateTime } from "@/shared/validations/capture";
import { expandExtractedJobDates } from "@/shared/lib/capture-dates";
import type { CalendarConflictItem } from "@/shared/validations/calendar";
import type {
  ApplicantDto,
  ApplicationCancelRequestDto,
  CreateJobInput,
  DecideCancellationInput,
  EmployerJobDto,
  JobDetailDto,
  JobListQuery,
  JobSummaryDto,
  RequestCancellationInput,
  UpdateApplicationStatusInput,
  UpdateJobInput,
  WorkerApplicationDto,
} from "@/shared/validations/job";

function toCancelRequestDto(app: {
  cancelRequestedBy: "WORKER" | "EMPLOYER" | null;
  cancelRequestReason: string | null;
  cancelRequestedAt: Date | null;
  cancelRequestStatus: string | null;
}): ApplicationCancelRequestDto | null {
  if (
    !app.cancelRequestedBy ||
    !app.cancelRequestReason ||
    !app.cancelRequestedAt ||
    (app.cancelRequestStatus !== "PENDING" &&
      app.cancelRequestStatus !== "APPROVED" &&
      app.cancelRequestStatus !== "REJECTED")
  ) {
    return null;
  }
  return {
    requestedBy: app.cancelRequestedBy,
    reason: app.cancelRequestReason,
    requestedAt: app.cancelRequestedAt.toISOString(),
    status: app.cancelRequestStatus,
  };
}

// ---------- helpers ----------

const summaryInclude = {
  employer: { select: { companyName: true } },
  _count: { select: { applications: { where: { status: "ACCEPTED" as const } } } },
} satisfies Prisma.JobInclude;

type JobWithSummary = Prisma.JobGetPayload<{ include: typeof summaryInclude }>;

function toNumber(value: Prisma.Decimal | null): number | null {
  return value === null ? null : Number(value);
}

function toJobSummary(job: JobWithSummary): JobSummaryDto {
  return {
    id: job.id,
    title: job.title,
    category: job.category,
    venue: job.venue,
    address: job.address,
    startAt: job.startAt.toISOString(),
    endAt: job.endAt.toISOString(),
    hourlyRate: toNumber(job.hourlyRate),
    totalPayment: toNumber(job.totalPayment),
    currency: job.currency,
    requiredWorkers: job.requiredWorkers,
    acceptedCount: job._count.applications,
    status: job.status,
    companyName: job.employer.companyName,
    dressCode: job.dressCode,
  };
}

function mytParts(date: Date): { jobDate: string; time: string } {
  const jobDate = new Intl.DateTimeFormat("sv-SE", {
    timeZone: MALAYSIA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  const time = new Intl.DateTimeFormat("sv-SE", {
    timeZone: MALAYSIA_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return { jobDate, time };
}

function formatMytShort(date: Date): string {
  return new Intl.DateTimeFormat("en-MY", {
    timeZone: MALAYSIA_TIMEZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

async function getOwnedJobOrThrow(employerId: string, jobId: string) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) throw new AuthError("NOT_FOUND", "Job not found.", 404);
  if (job.employerId !== employerId) {
    throw new AuthError("FORBIDDEN", "You do not own this job.", 403);
  }
  return job;
}

function conflictMessage(conflicts: CalendarConflictItem[]): string {
  const first = conflicts[0];
  const extra = conflicts.length > 1 ? ` and ${conflicts.length - 1} more` : "";
  return `This shift overlaps with "${first?.title ?? "another shift"}"${extra}. Please confirm to continue.`;
}

// ---------- worker marketplace ----------

export async function listOpenJobs(query: JobListQuery): Promise<JobSummaryDto[]> {
  const where: Prisma.JobWhereInput = {
    status: "OPEN",
    endAt: { gt: new Date() },
  };
  const and: Prisma.JobWhereInput[] = [];

  if (query.q) {
    and.push({
      OR: [
        { title: { contains: query.q, mode: "insensitive" } },
        { description: { contains: query.q, mode: "insensitive" } },
        { category: { contains: query.q, mode: "insensitive" } },
        { employer: { companyName: { contains: query.q, mode: "insensitive" } } },
      ],
    });
  }
  if (query.location) {
    and.push({
      OR: [
        { venue: { contains: query.location, mode: "insensitive" } },
        { address: { contains: query.location, mode: "insensitive" } },
      ],
    });
  }
  if (query.category) {
    and.push({ category: { contains: query.category, mode: "insensitive" } });
  }
  if (query.date) {
    const { start, end } = getMytDayRange(query.date);
    and.push({ startAt: { lt: end }, endAt: { gt: start } });
  }
  if (query.dateFrom) {
    const { start } = getMytDayRange(query.dateFrom);
    and.push({ endAt: { gt: start } });
  }
  if (query.dateTo) {
    const { end } = getMytDayRange(query.dateTo);
    and.push({ startAt: { lt: end } });
  }
  if (query.minRate !== undefined) {
    and.push({ hourlyRate: { gte: query.minRate } });
  }
  if (query.maxRate !== undefined) {
    and.push({ hourlyRate: { lte: query.maxRate } });
  }
  if (and.length) where.AND = and;

  const jobs = await prisma.job.findMany({
    where,
    relationLoadStrategy: "join",
    include: summaryInclude,
    orderBy: { startAt: "asc" },
    take: 60,
  });

  const summaries = jobs.map(toJobSummary);
  if (query.sort === "highest_pay") {
    summaries.sort((a, b) => {
      const rateA = a.hourlyRate ?? a.totalPayment ?? 0;
      const rateB = b.hourlyRate ?? b.totalPayment ?? 0;
      if (rateB !== rateA) return rateB - rateA;
      return a.startAt.localeCompare(b.startAt);
    });
  }
  return summaries;
}

export async function getJobDetailForViewer(
  jobId: string,
  viewer: CurrentUser | null
): Promise<JobDetailDto> {
  const worker = viewer?.role === "WORKER" ? viewer.workerProfile : null;
  const jobInclude = {
    ...summaryInclude,
    employer: { select: { id: true, companyName: true, industry: true, website: true } },
  } as const;

  let job: Awaited<ReturnType<typeof prisma.job.findUnique<{ where: { id: string }; include: typeof jobInclude }>>>;
  let existingApplication: { id: string; status: "PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN" } | null = null;
  let acceptedApps: Array<{
    id: string;
    job: { id: string; title: string; venue: string; startAt: Date; endAt: Date };
  }> = [];
  let confirmedCaptures: Array<{
    id: string;
    jobTitle: string | null;
    venue: string | null;
    startAt: Date | null;
    endAt: Date | null;
  }> = [];

  if (worker) {
    [job, existingApplication, acceptedApps, confirmedCaptures] = await Promise.all([
      prisma.job.findUnique({
        where: { id: jobId },
        relationLoadStrategy: "join",
        include: jobInclude,
      }),
      prisma.application.findUnique({
        where: { jobId_workerId: { jobId, workerId: worker.id } },
        select: { id: true, status: true },
      }),
      prisma.application.findMany({
        where: { workerId: worker.id, status: "ACCEPTED" },
        relationLoadStrategy: "join",
        select: {
          id: true,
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
          workerId: worker.id,
          commitmentStatus: "CONFIRMED",
          startAt: { not: null },
          endAt: { not: null },
        },
        select: {
          id: true,
          jobTitle: true,
          venue: true,
          startAt: true,
          endAt: true,
        },
      }),
    ]);
  } else {
    job = await prisma.job.findUnique({
      where: { id: jobId },
      relationLoadStrategy: "join",
      include: jobInclude,
    });
  }

  const isOwner = Boolean(
    viewer?.employerProfile && job && job.employerId === viewer.employerProfile.id
  );
  // DRAFT / CANCELLED listings are only visible to their owner.
  if (!job || ((job.status === "DRAFT" || job.status === "CANCELLED") && !isOwner)) {
    throw new AuthError("NOT_FOUND", "Job not found.", 404);
  }

  const summary = toJobSummary(job);
  let myApplication: JobDetailDto["myApplication"] = null;
  const conflicts: CalendarConflictItem[] = [];
  const bufferWarnings: CalendarConflictItem[] = [];
  let applyBlockReason: JobDetailDto["applyBlockReason"] = getApplyBlockReason(job);

  if (worker) {
    if (existingApplication && existingApplication.status !== "WITHDRAWN") {
      myApplication = existingApplication;
      applyBlockReason = applyBlockReason ?? "ALREADY_APPLIED";
    }

    for (const app of acceptedApps) {
      if (app.id === job.id || app.job.id === job.id) continue;
      const item: CalendarConflictItem = {
        id: app.id,
        title: app.job.title,
        source: "MARKETPLACE",
        startAt: app.job.startAt.toISOString(),
        endAt: app.job.endAt.toISOString(),
        venue: app.job.venue,
      };
      if (hasTimeOverlap(job.startAt, job.endAt, app.job.startAt, app.job.endAt)) {
        conflicts.push(item);
      } else if (hasBufferGapWarning(job.startAt, job.endAt, app.job.startAt, app.job.endAt, 60)) {
        bufferWarnings.push(item);
      }
    }

    for (const cap of confirmedCaptures) {
      if (!cap.startAt || !cap.endAt || cap.id === job.id) continue;
      const item: CalendarConflictItem = {
        id: cap.id,
        title: cap.jobTitle ?? "External Shift",
        source: "EXTERNAL_CHAT",
        startAt: cap.startAt.toISOString(),
        endAt: cap.endAt.toISOString(),
        venue: cap.venue,
      };
      if (hasTimeOverlap(job.startAt, job.endAt, cap.startAt, cap.endAt)) {
        conflicts.push(item);
      } else if (hasBufferGapWarning(job.startAt, job.endAt, cap.startAt, cap.endAt, 60)) {
        bufferWarnings.push(item);
      }
    }
  } else {
    applyBlockReason = applyBlockReason ?? "NOT_WORKER";
  }

  return {
    ...summary,
    description: job.description,
    instructions: job.instructions,
    employer: {
      companyName: job.employer.companyName,
      industry: job.employer.industry,
      website: job.employer.website,
    },
    myApplication,
    conflicts,
    bufferWarnings,
    canApply: applyBlockReason === null,
    applyBlockReason,
  };
}

export async function applyToJob(
  user: CurrentUser,
  jobId: string,
  acknowledgeConflict: boolean
): Promise<{ applicationId: string; status: "PENDING" }> {
  const worker = assertWorkerProfile(user);
  const [job, existing] = await Promise.all([
    prisma.job.findUnique({
      where: { id: jobId },
      select: { id: true, status: true, startAt: true, endAt: true },
    }),
    prisma.application.findUnique({
      where: { jobId_workerId: { jobId, workerId: worker.id } },
      select: { id: true, status: true },
    }),
  ]);
  if (!job || job.status === "DRAFT" || job.status === "CANCELLED") {
    throw new AuthError("NOT_FOUND", "Job not found.", 404);
  }

  const blocked = getApplyBlockReason(job);
  if (blocked === "JOB_NOT_OPEN") {
    throw new AuthError("JOB_CLOSED", "This job is no longer accepting applications.", 409);
  }
  if (blocked === "JOB_STARTED") {
    throw new AuthError("JOB_STARTED", "This shift has already started.", 409);
  }

  if (existing && existing.status !== "WITHDRAWN") {
    throw new AuthError("ALREADY_APPLIED", "You have already applied for this job.", 409);
  }

  if (!acknowledgeConflict) {
    const { conflicts } = await detectConflicts(worker.id, job.startAt, job.endAt, job.id);
    if (conflicts.length) {
      throw new AuthError("CONFLICT_UNACKNOWLEDGED", conflictMessage(conflicts), 409);
    }
  }

  try {
    const application = existing
      ? await prisma.application.update({
          where: { id: existing.id },
          data: { status: "PENDING", appliedAt: new Date() },
          select: { id: true },
        })
      : await prisma.application.create({
          data: { jobId, workerId: worker.id, status: "PENDING" },
          select: { id: true },
        });
    return { applicationId: application.id, status: "PENDING" };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AuthError("ALREADY_APPLIED", "You have already applied for this job.", 409);
    }
    throw error;
  }
}

export async function listWorkerApplications(user: CurrentUser): Promise<WorkerApplicationDto[]> {
  const worker = assertWorkerProfile(user);
  const applications = await prisma.application.findMany({
    where: { workerId: worker.id },
    include: {
      job: { include: summaryInclude },
      attendance: { select: { id: true, status: true } },
    },
    orderBy: { appliedAt: "desc" },
  });

  return applications.map((app) => ({
    id: app.id,
    status: app.status,
    appliedAt: app.appliedAt.toISOString(),
    attendanceStatus: app.attendance?.status ?? null,
    attendanceId: app.attendance?.id ?? null,
    canWithdraw: canWorkerWithdraw(app.status, app.attendance?.status),
    cancelRequest: toCancelRequestDto(app),
    job: toJobSummary(app.job),
  }));
}

// ---------- employer job management ----------

function toEmployerJob(
  job: JobWithSummary & {
    applications: { status: string; attendance: { status: string; verificationStatus: string } | null }[];
  }
): EmployerJobDto {
  const counts = { pending: 0, accepted: 0, rejected: 0, withdrawn: 0 };
  const attendance = { notStarted: 0, checkedIn: 0, awaitingVerification: 0, verified: 0, flagged: 0 };
  for (const app of job.applications) {
    const key = app.status.toLowerCase() as keyof typeof counts;
    if (key in counts) counts[key] += 1;
    if (app.status !== "ACCEPTED") continue;
    const record = app.attendance;
    if (record?.verificationStatus === "VERIFIED") attendance.verified += 1;
    else if (record?.verificationStatus === "FLAGGED") attendance.flagged += 1;
    else if (record?.status === "CHECKED_OUT") attendance.awaitingVerification += 1;
    else if (record?.status === "CHECKED_IN") attendance.checkedIn += 1;
    else attendance.notStarted += 1;
  }
  return {
    ...toJobSummary(job),
    description: job.description,
    instructions: job.instructions,
    counts,
    attendance,
  };
}

const employerJobInclude = {
  ...summaryInclude,
  applications: { select: { status: true, attendance: { select: { status: true, verificationStatus: true } } } },
} satisfies Prisma.JobInclude;

export async function listEmployerJobs(user: CurrentUser): Promise<EmployerJobDto[]> {
  const employer = assertEmployerProfile(user);
  const jobs = await prisma.job.findMany({
    where: { employerId: employer.id },
    relationLoadStrategy: "join",
    include: employerJobInclude,
    orderBy: [{ startAt: "desc" }],
  });
  return jobs.map(toEmployerJob);
}

export async function getEmployerJob(user: CurrentUser, jobId: string): Promise<EmployerJobDto> {
  const employer = assertEmployerProfile(user);
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    relationLoadStrategy: "join",
    include: employerJobInclude,
  });
  if (!job) throw new AuthError("NOT_FOUND", "Job not found.", 404);
  if (job.employerId !== employer.id) {
    throw new AuthError("FORBIDDEN", "You do not own this job.", 403);
  }
  return toEmployerJob(job);
}

export async function createJobs(
  user: CurrentUser,
  input: CreateJobInput
): Promise<EmployerJobDto[]> {
  const employer = assertEmployerProfile(user);
  const expanded = expandExtractedJobDates(
    {
      jobDate: input.jobDate,
      endDate: input.endDate ?? null,
      jobDates: input.jobDates ?? [],
    },
    14
  );
  const targetDates = expanded.length > 0 ? expanded : [input.jobDate];

  const created = await prisma.$transaction(
    targetDates.map((dateStr) =>
      prisma.job.create({
        data: {
          employerId: employer.id,
          title: input.title,
          description: input.description,
          category: input.category ?? null,
          venue: input.venue,
          address: input.address ?? null,
          startAt: buildMytDateTime(dateStr, input.startTime),
          endAt: buildMytDateTime(dateStr, input.endTime),
          hourlyRate: input.hourlyRate ?? null,
          totalPayment: input.totalPayment ?? null,
          requiredWorkers: input.requiredWorkers,
          dressCode: input.dressCode ?? null,
          instructions: input.instructions ?? null,
          status: input.publish ? "OPEN" : "DRAFT",
        },
        include: employerJobInclude,
      })
    )
  );

  return created.map(toEmployerJob);
}

export async function createJob(user: CurrentUser, input: CreateJobInput): Promise<EmployerJobDto> {
  const created = await createJobs(user, input);
  return created[0];
}

export async function updateJob(
  user: CurrentUser,
  jobId: string,
  input: UpdateJobInput
): Promise<EmployerJobDto> {
  const employer = assertEmployerProfile(user);
  const job = await getOwnedJobOrThrow(employer.id, jobId);

  if (job.status === "CANCELLED") {
    throw new AuthError("JOB_CANCELLED", "Cancelled jobs cannot be edited.", 409);
  }
  if (input.status && input.status !== job.status) {
    if (!canTransitionJobStatus(job.status as JobStatusValue, input.status)) {
      throw new AuthError(
        "INVALID_STATUS_TRANSITION",
        `Cannot change a ${job.status} job to ${input.status}.`,
        409
      );
    }
  }

  const data: Prisma.JobUpdateInput = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.description !== undefined) data.description = input.description;
  if (input.category !== undefined) data.category = input.category;
  if (input.venue !== undefined) data.venue = input.venue;
  if (input.address !== undefined) data.address = input.address;
  if (input.hourlyRate !== undefined) data.hourlyRate = input.hourlyRate;
  if (input.totalPayment !== undefined) data.totalPayment = input.totalPayment;
  if (input.requiredWorkers !== undefined) data.requiredWorkers = input.requiredWorkers;
  if (input.dressCode !== undefined) data.dressCode = input.dressCode;
  if (input.instructions !== undefined) data.instructions = input.instructions;
  if (input.status !== undefined) data.status = input.status;

  if (input.jobDate || input.startTime || input.endTime) {
    const start = mytParts(job.startAt);
    const end = mytParts(job.endAt);
    const jobDate = input.jobDate ?? start.jobDate;
    const startAt = buildMytDateTime(jobDate, input.startTime ?? start.time);
    const endAt = buildMytDateTime(jobDate, input.endTime ?? end.time);
    if (endAt <= startAt) {
      throw new AuthError("VALIDATION_ERROR", "End time must be after start time.", 400);
    }
    data.startAt = startAt;
    data.endAt = endAt;
  }

  const updated = await prisma.job.update({
    where: { id: jobId },
    data,
    include: employerJobInclude,
  });
  return toEmployerJob(updated);
}

/** DELETE /api/jobs/:id — removes an untouched draft, otherwise closes the listing. */
export async function closeOrRemoveJob(
  user: CurrentUser,
  jobId: string
): Promise<{ removed: boolean; status: JobStatusValue | null }> {
  const employer = assertEmployerProfile(user);
  const job = await getOwnedJobOrThrow(employer.id, jobId);

  if (job.status === "DRAFT") {
    const applications = await prisma.application.count({ where: { jobId } });
    if (applications === 0) {
      await prisma.job.delete({ where: { id: jobId } });
      return { removed: true, status: null };
    }
  }
  if (job.status === "OPEN" || job.status === "DRAFT") {
    const next = job.status === "OPEN" ? "CLOSED" : "CANCELLED";
    await prisma.job.update({ where: { id: jobId }, data: { status: next } });
    return { removed: false, status: next };
  }
  return { removed: false, status: job.status };
}

interface ApplicantRowForDto {
  id: string;
  workerId: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN";
  appliedAt: Date;
  cancelRequestedBy: "WORKER" | "EMPLOYER" | null;
  cancelRequestReason: string | null;
  cancelRequestedAt: Date | null;
  cancelRequestStatus: string | null;
  worker: {
    id: string;
    headline: string | null;
    bio: string | null;
    skills: string[];
    languages: string[];
    comCardUrl: string | null;
    isPassportPublic: boolean;
    passportToken: string;
    phone: string | null;
    user: { fullName: string };
  };
  attendance: { id: string; status: string } | null;
}

async function buildApplicantDtos(
  job: { id: string; title: string; startAt: Date; endAt: Date },
  companyName: string,
  applications: ApplicantRowForDto[]
): Promise<ApplicantDto[]> {
  if (applications.length === 0) {
    return [];
  }

  const workerIds = Array.from(new Set(applications.map((app) => app.workerId)));
  const pendingWorkerIds = Array.from(
    new Set(applications.filter((app) => app.status === "PENDING").map((app) => app.workerId))
  );
  const comCardPaths = applications
    .map((app) => app.worker.comCardUrl)
    .filter((path): path is string => Boolean(path));

  const [ratings, verified, overlappingApps, overlappingCaptures, signedComCards] =
    await Promise.all([
      prisma.review.groupBy({
        by: ["workerId"],
        where: { workerId: { in: workerIds }, direction: "EMPLOYER_TO_WORKER", isPublished: true },
        _avg: { rating: true },
        _count: { _all: true },
      }),
      prisma.attendance.groupBy({
        by: ["workerId"],
        where: { workerId: { in: workerIds }, verificationStatus: "VERIFIED" },
        _count: { _all: true },
      }),
      pendingWorkerIds.length > 0
        ? prisma.application.findMany({
            where: {
              workerId: { in: pendingWorkerIds },
              status: "ACCEPTED",
              job: {
                id: { not: job.id },
                startAt: { lt: job.endAt },
                endAt: { gt: job.startAt },
              },
            },
            relationLoadStrategy: "join",
            select: {
              id: true,
              workerId: true,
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
          })
        : Promise.resolve([]),
      pendingWorkerIds.length > 0
        ? prisma.jobCapture.findMany({
            where: {
              workerId: { in: pendingWorkerIds },
              commitmentStatus: "CONFIRMED",
              startAt: { not: null, lt: job.endAt },
              endAt: { not: null, gt: job.startAt },
            },
            select: {
              id: true,
              workerId: true,
              jobTitle: true,
              venue: true,
              startAt: true,
              endAt: true,
            },
          })
        : Promise.resolve([]),
      comCardPaths.length > 0
        ? createSignedFileUrls(STORAGE_BUCKETS.COMCARDS, comCardPaths)
        : Promise.resolve(new Map<string, string | null>()),
    ]);

  const ratingByWorker = new Map(ratings.map((row) => [row.workerId, row]));
  const shiftsByWorker = new Map(verified.map((row) => [row.workerId, row._count._all]));
  const conflictsByWorker = new Map<string, CalendarConflictItem[]>();

  for (const overlap of overlappingApps) {
    if (overlap.id === job.id || overlap.job.id === job.id) continue;
    if (!hasTimeOverlap(job.startAt, job.endAt, overlap.job.startAt, overlap.job.endAt)) continue;
    const list = conflictsByWorker.get(overlap.workerId) ?? [];
    list.push({
      id: overlap.id,
      title: overlap.job.title,
      source: "MARKETPLACE",
      startAt: overlap.job.startAt.toISOString(),
      endAt: overlap.job.endAt.toISOString(),
      venue: overlap.job.venue,
    });
    conflictsByWorker.set(overlap.workerId, list);
  }

  for (const capture of overlappingCaptures) {
    if (!capture.startAt || !capture.endAt || capture.id === job.id) continue;
    if (!hasTimeOverlap(job.startAt, job.endAt, capture.startAt, capture.endAt)) continue;
    const list = conflictsByWorker.get(capture.workerId) ?? [];
    list.push({
      id: capture.id,
      title: capture.jobTitle ?? "External Shift",
      source: "EXTERNAL_CHAT",
      startAt: capture.startAt.toISOString(),
      endAt: capture.endAt.toISOString(),
      venue: capture.venue,
    });
    conflictsByWorker.set(capture.workerId, list);
  }

  return applications.map((app): ApplicantDto => {
    const rating = ratingByWorker.get(app.workerId);
    const conflicts = app.status === "PENDING" ? (conflictsByWorker.get(app.workerId) ?? []) : [];
    const comCardUrl = app.worker.comCardUrl
      ? (signedComCards.get(app.worker.comCardUrl) ?? null)
      : null;
    const message = `Hi ${app.worker.user.fullName}, this is ${companyName} on JomParttime about your application for "${job.title}" on ${formatMytShort(job.startAt)}.`;

    return {
      applicationId: app.id,
      status: app.status,
      appliedAt: app.appliedAt.toISOString(),
      attendanceStatus: app.attendance?.status ?? null,
      attendanceId: app.attendance?.id ?? null,
      worker: {
        id: app.worker.id,
        fullName: app.worker.user.fullName,
        headline: app.worker.headline,
        bio: app.worker.bio,
        skills: app.worker.skills,
        languages: app.worker.languages,
        comCardUrl,
        passportPath: app.worker.isPassportPublic
          ? `/passport/public/${app.worker.passportToken}`
          : null,
        averageRating:
          rating?._avg.rating != null ? Math.round(rating._avg.rating * 10) / 10 : null,
        totalReviews: rating?._count._all ?? 0,
        completedShifts: shiftsByWorker.get(app.workerId) ?? 0,
      },
      whatsappUrl: buildWhatsAppUrl(app.worker.phone, message),
      conflicts,
      cancelRequest: toCancelRequestDto(app),
    };
  });
}

export async function getEmployerJobWithApplicants(
  user: CurrentUser,
  jobId: string
): Promise<{ job: EmployerJobDto; applicants: ApplicantDto[] }> {
  const employer = assertEmployerProfile(user);
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    relationLoadStrategy: "join",
    include: {
      ...summaryInclude,
      applications: {
        include: {
          worker: { include: { user: { select: { fullName: true } } } },
          attendance: { select: { id: true, status: true, verificationStatus: true } },
        },
        orderBy: { appliedAt: "asc" },
      },
    },
  });

  if (!job) throw new AuthError("NOT_FOUND", "Job not found.", 404);
  if (job.employerId !== employer.id) {
    throw new AuthError("FORBIDDEN", "You do not own this job.", 403);
  }

  const applicants = await buildApplicantDtos(job, employer.companyName, job.applications);
  return {
    job: toEmployerJob(job),
    applicants,
  };
}

export async function listJobApplicants(user: CurrentUser, jobId: string): Promise<ApplicantDto[]> {
  const employer = assertEmployerProfile(user);
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    relationLoadStrategy: "join",
    select: {
      id: true,
      employerId: true,
      title: true,
      startAt: true,
      endAt: true,
      applications: {
        include: {
          worker: { include: { user: { select: { fullName: true } } } },
          attendance: { select: { id: true, status: true } },
        },
        orderBy: { appliedAt: "asc" },
      },
    },
  });

  if (!job) throw new AuthError("NOT_FOUND", "Job not found.", 404);
  if (job.employerId !== employer.id) {
    throw new AuthError("FORBIDDEN", "You do not own this job.", 403);
  }

  return buildApplicantDtos(job, employer.companyName, job.applications);
}

// ---------- application status ----------

export async function updateApplicationStatus(
  user: CurrentUser,
  applicationId: string,
  input: UpdateApplicationStatusInput
): Promise<{ applicationId: string; status: string }> {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      status: true,
      workerId: true,
      job: {
        select: { id: true, employerId: true, status: true, startAt: true, endAt: true, requiredWorkers: true },
      },
      attendance: { select: { status: true } },
    },
  });
  if (!application) throw new AuthError("NOT_FOUND", "Application not found.", 404);
  const attendanceStatus = application.attendance?.status;

  if (input.status === "WITHDRAWN") {
    const worker = assertWorkerProfile(user);
    if (application.workerId !== worker.id) {
      throw new AuthError("FORBIDDEN", "You do not own this application.", 403);
    }
    if (application.status === "ACCEPTED") {
      throw new AuthError(
        "CANCELLATION_APPROVAL_REQUIRED",
        "Accepted shifts require a mutual cancellation request.",
        409
      );
    }
    if (!canWorkerWithdraw(application.status, attendanceStatus)) {
      throw new AuthError(
        "INVALID_STATUS_TRANSITION",
        "This application can no longer be withdrawn.",
        409
      );
    }
  } else {
    const employer = assertEmployerProfile(user);
    if (application.job.employerId !== employer.id) {
      throw new AuthError("FORBIDDEN", "You do not own this job.", 403);
    }
    if (application.job.status === "CANCELLED") {
      throw new AuthError("JOB_CANCELLED", "This job has been cancelled.", 409);
    }
    if (application.status === "ACCEPTED" && input.status === "REJECTED") {
      throw new AuthError(
        "CANCELLATION_APPROVAL_REQUIRED",
        "Accepted shifts require a mutual cancellation request.",
        409
      );
    }
    if (!canEmployerDecide(application.status, input.status, attendanceStatus)) {
      throw new AuthError(
        "INVALID_STATUS_TRANSITION",
        `Cannot change a ${application.status} application to ${input.status}.`,
        409
      );
    }
    if (input.status === "ACCEPTED" && application.status !== "ACCEPTED") {
      if (application.job.endAt <= new Date()) {
        throw new AuthError("JOB_ENDED", "This shift has already ended.", 409);
      }
      const accepted = await prisma.application.count({
        where: { jobId: application.job.id, status: "ACCEPTED" },
      });
      if (accepted >= application.job.requiredWorkers) {
        throw new AuthError("JOB_FULL", "All spots for this shift are filled.", 409);
      }
    }
    if (input.status === "ACCEPTED" && !input.acknowledgeConflict) {
      const { conflicts } = await detectConflicts(
        application.workerId,
        application.job.startAt,
        application.job.endAt,
        application.job.id
      );
      if (conflicts.length) {
        throw new AuthError(
          "CONFLICT_UNACKNOWLEDGED",
          `This worker already has a shift at this time ("${conflicts[0]?.title}"). Confirm to accept anyway.`,
          409
        );
      }
    }
  }

  const updated = await prisma.application.update({
    where: { id: applicationId },
    data: { status: input.status },
    select: { id: true, status: true },
  });
  return { applicationId: updated.id, status: updated.status };
}

export async function requestApplicationCancellation(
  user: CurrentUser,
  applicationId: string,
  input: RequestCancellationInput
): Promise<{
  applicationId: string;
  cancelRequest: ApplicationCancelRequestDto;
}> {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      status: true,
      workerId: true,
      cancelRequestStatus: true,
      job: { select: { employerId: true } },
      attendance: { select: { status: true } },
    },
  });

  if (!application) {
    throw new AuthError("NOT_FOUND", "Application not found.", 404);
  }

  if (user.role === "WORKER") {
    const worker = assertWorkerProfile(user);
    if (application.workerId !== worker.id) {
      throw new AuthError("FORBIDDEN", "You do not own this application.", 403);
    }
  } else {
    const employer = assertEmployerProfile(user);
    if (application.job.employerId !== employer.id) {
      throw new AuthError("FORBIDDEN", "You do not own this job.", 403);
    }
  }

  const attendanceStatus = application.attendance?.status;
  if (attendanceStatus && attendanceStatus !== "NOT_STARTED") {
    throw new AuthError(
      "ATTENDANCE_STARTED",
      "Cannot request cancellation after attendance has started.",
      409
    );
  }

  if (application.cancelRequestStatus === "PENDING") {
    throw new AuthError(
      "ALREADY_REQUESTED",
      "A cancellation request is already pending.",
      409
    );
  }

  if (
    !canRequestCancellation(
      application.status,
      attendanceStatus,
      application.cancelRequestStatus
    )
  ) {
    throw new AuthError(
      "INVALID_STATUS_TRANSITION",
      "Only accepted shifts before check-in can request mutual cancellation.",
      409
    );
  }

  const updated = await prisma.application.update({
    where: { id: applicationId },
    data: {
      cancelRequestedBy: user.role,
      cancelRequestReason: input.reason,
      cancelRequestedAt: new Date(),
      cancelRequestStatus: "PENDING",
    },
    select: {
      id: true,
      cancelRequestedBy: true,
      cancelRequestReason: true,
      cancelRequestedAt: true,
      cancelRequestStatus: true,
    },
  });

  const cancelRequest = toCancelRequestDto(updated);
  if (!cancelRequest) {
    throw new AuthError("INTERNAL_ERROR", "Unable to create cancellation request.", 500);
  }

  return { applicationId: updated.id, cancelRequest };
}

export async function decideApplicationCancellation(
  user: CurrentUser,
  applicationId: string,
  input: DecideCancellationInput
): Promise<{
  applicationId: string;
  status: string;
  cancelRequestStatus: "APPROVED" | "REJECTED";
}> {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      id: true,
      status: true,
      workerId: true,
      cancelRequestedBy: true,
      cancelRequestStatus: true,
      job: { select: { employerId: true } },
    },
  });

  if (!application) {
    throw new AuthError("NOT_FOUND", "Application not found.", 404);
  }

  if (user.role === "WORKER") {
    const worker = assertWorkerProfile(user);
    if (application.workerId !== worker.id) {
      throw new AuthError("FORBIDDEN", "You do not own this application.", 403);
    }
  } else {
    const employer = assertEmployerProfile(user);
    if (application.job.employerId !== employer.id) {
      throw new AuthError("FORBIDDEN", "You do not own this job.", 403);
    }
  }

  if (application.cancelRequestStatus !== "PENDING" || !application.cancelRequestedBy) {
    throw new AuthError(
      "NO_PENDING_REQUEST",
      "There is no pending cancellation request on this shift.",
      409
    );
  }

  if (
    !canRespondToCancelRequest(
      user.role,
      application.cancelRequestedBy,
      application.cancelRequestStatus
    )
  ) {
    throw new AuthError(
      "FORBIDDEN",
      "Only the other party may approve or decline this cancellation request.",
      403
    );
  }

  const outcome = resolveCancellationDecision(
    application.cancelRequestedBy,
    input.decision
  );

  const updated = await prisma.application.update({
    where: { id: applicationId },
    data: {
      cancelRequestStatus: outcome.cancelRequestStatus,
      status: outcome.nextApplicationStatus,
    },
    select: { id: true, status: true },
  });

  return {
    applicationId: updated.id,
    status: updated.status,
    cancelRequestStatus: outcome.cancelRequestStatus,
  };
}
