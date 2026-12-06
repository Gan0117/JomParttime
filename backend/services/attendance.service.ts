import "server-only";
import { Prisma } from "@prisma/client";
import { AuthError } from "@/backend/auth/session";
import { prisma } from "@/backend/db/prisma";
import {
  burnAttendanceWatermark,
  computeSha256Hex,
} from "@/backend/services/watermark.service";
import {
  createSignedFileUrl,
  createSignedFileUrls,
  StorageValidationError,
  uploadPrivateFile,
} from "@/backend/supabase/storage";
import { STORAGE_BUCKETS } from "@/shared/constants";
import {
  calculateVerifiedHours,
  canTransitionAttendance,
  type AttendanceStatusValue,
} from "@/shared/lib/attendance-math";
import type {
  AttendanceDetailDto,
  PicAttendanceItemDto,
} from "@/shared/validations/attendance";

const ATTENDANCE_MAX_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_PHOTO_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

async function validateAttendancePhoto(file: File): Promise<Buffer> {
  if (!file || file.size === 0) {
    throw new StorageValidationError(
      "VALIDATION_ERROR",
      "Live camera photo is required.",
      400
    );
  }

  if (file.size > ATTENDANCE_MAX_BYTES) {
    throw new StorageValidationError(
      "FILE_TOO_LARGE",
      "Attendance photo must be 10MB or smaller.",
      400
    );
  }

  if (!ALLOWED_PHOTO_MIMES.has(file.type)) {
    throw new StorageValidationError(
      "UNSUPPORTED_FILE_TYPE",
      "Attendance photo must be JPEG, PNG, or WebP.",
      400
    );
  }

  return Buffer.from(await file.arrayBuffer());
}

async function toAttendanceDetailDto(
  app: {
    id: string;
    job: {
      id: string;
      title: string;
      venue: string;
      startAt: Date;
      endAt: Date;
      employer: { companyName: string };
    };
    attendance: {
      id: string;
      status: AttendanceStatusValue;
      verificationStatus: "PENDING" | "VERIFIED" | "FLAGGED";
      checkInAt: Date | null;
      checkOutAt: Date | null;
      checkInImageUrl: string | null;
      checkOutImageUrl: string | null;
      checkInLatitude: number | null;
      checkInLongitude: number | null;
      checkOutLatitude: number | null;
      checkOutLongitude: number | null;
      checkInVenue: string | null;
      checkOutVenue: string | null;
      checkInImageHash: string | null;
      checkOutImageHash: string | null;
      verifiedHours: Prisma.Decimal | null;
      verificationNote: string | null;
      verifiedAt: Date | null;
    } | null;
  },
  options?: {
    includeSignedUrls?: boolean;
    signedUrlMap?: Map<string, string | null>;
  }
): Promise<AttendanceDetailDto> {
  const att = app.attendance;
  const includeSignedUrls = options?.includeSignedUrls ?? true;

  let checkInSignedUrl: string | null = null;
  let checkOutSignedUrl: string | null = null;

  if (includeSignedUrls && att) {
    if (options?.signedUrlMap) {
      checkInSignedUrl = att.checkInImageUrl
        ? (options.signedUrlMap.get(att.checkInImageUrl) ?? null)
        : null;
      checkOutSignedUrl = att.checkOutImageUrl
        ? (options.signedUrlMap.get(att.checkOutImageUrl) ?? null)
        : null;
    } else {
      [checkInSignedUrl, checkOutSignedUrl] = await Promise.all([
        att.checkInImageUrl
          ? createSignedFileUrl(STORAGE_BUCKETS.ATTENDANCE, att.checkInImageUrl)
          : Promise.resolve(null),
        att.checkOutImageUrl
          ? createSignedFileUrl(STORAGE_BUCKETS.ATTENDANCE, att.checkOutImageUrl)
          : Promise.resolve(null),
      ]);
    }
  }

  return {
    id: att?.id ?? null,
    applicationId: app.id,
    jobId: app.job.id,
    jobTitle: app.job.title,
    companyName: app.job.employer.companyName,
    venue: app.job.venue,
    startAt: app.job.startAt.toISOString(),
    endAt: app.job.endAt.toISOString(),
    status: att?.status ?? "NOT_STARTED",
    verificationStatus: att?.verificationStatus ?? "PENDING",
    checkInAt: att?.checkInAt ? att.checkInAt.toISOString() : null,
    checkOutAt: att?.checkOutAt ? att.checkOutAt.toISOString() : null,
    checkInSignedUrl,
    checkOutSignedUrl,
    checkInLatitude: att?.checkInLatitude ?? null,
    checkInLongitude: att?.checkInLongitude ?? null,
    checkOutLatitude: att?.checkOutLatitude ?? null,
    checkOutLongitude: att?.checkOutLongitude ?? null,
    checkInVenue: att?.checkInVenue ?? null,
    checkOutVenue: att?.checkOutVenue ?? null,
    checkInImageHash: att?.checkInImageHash ?? null,
    checkOutImageHash: att?.checkOutImageHash ?? null,
    verifiedHours: att?.verifiedHours ? Number(att.verifiedHours) : null,
    verificationNote: att?.verificationNote ?? null,
    verifiedAt: att?.verifiedAt ? att.verifiedAt.toISOString() : null,
  };
}

export async function listWorkerAttendanceShifts(
  userId: string,
  workerProfileId?: string,
  options?: { includeSignedUrls?: boolean }
): Promise<AttendanceDetailDto[]> {
  let resolvedWorkerId = workerProfileId;
  if (!resolvedWorkerId) {
    const worker = await prisma.workerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!worker) {
      throw new AuthError("FORBIDDEN", "Worker profile not found.", 403);
    }
    resolvedWorkerId = worker.id;
  }

  const applications = await prisma.application.findMany({
    where: {
      workerId: resolvedWorkerId,
      status: "ACCEPTED",
    },
    relationLoadStrategy: "join",
    include: {
      job: {
        include: {
          employer: { select: { companyName: true } },
        },
      },
      attendance: true,
    },
    orderBy: {
      job: { startAt: "asc" },
    },
  });

  const includeSignedUrls = options?.includeSignedUrls ?? true;
  if (!includeSignedUrls) {
    return Promise.all(
      applications.map((app) => toAttendanceDetailDto(app, { includeSignedUrls: false }))
    );
  }

  const imagePaths = applications.flatMap((app) => [
    app.attendance?.checkInImageUrl ?? "",
    app.attendance?.checkOutImageUrl ?? "",
  ]);
  const signedUrlMap = await createSignedFileUrls(STORAGE_BUCKETS.ATTENDANCE, imagePaths);

  return Promise.all(
    applications.map((app) =>
      toAttendanceDetailDto(app, { includeSignedUrls: true, signedUrlMap })
    )
  );
}

export async function getWorkerAttendanceDetail(
  userId: string,
  applicationId: string,
  workerProfileId?: string
): Promise<AttendanceDetailDto> {
  let resolvedWorkerId = workerProfileId;
  if (!resolvedWorkerId) {
    const worker = await prisma.workerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!worker) {
      throw new AuthError("FORBIDDEN", "Worker profile not found.", 403);
    }
    resolvedWorkerId = worker.id;
  }

  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      job: {
        include: {
          employer: { select: { companyName: true } },
        },
      },
      attendance: true,
    },
  });

  if (!application) {
    throw new AuthError("NOT_FOUND", "Shift application not found.", 404);
  }

  if (application.workerId !== resolvedWorkerId) {
    throw new AuthError("FORBIDDEN", "You do not own this application.", 403);
  }

  if (application.status !== "ACCEPTED") {
    throw new AuthError(
      "FORBIDDEN",
      "Attendance is only available for accepted shifts.",
      403
    );
  }

  return toAttendanceDetailDto(application);
}

export async function submitCheckIn(
  userId: string,
  applicationId: string,
  payload: {
    photoFile: File;
    latitude?: number | null;
    longitude?: number | null;
  }
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { workerProfile: true },
  });

  if (!user || !user.workerProfile) {
    throw new AuthError("FORBIDDEN", "Worker profile not found.", 403);
  }

  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      job: true,
      attendance: true,
    },
  });

  if (!application) {
    throw new AuthError("NOT_FOUND", "Shift application not found.", 404);
  }
  if (application.workerId !== user.workerProfile.id) {
    throw new AuthError("FORBIDDEN", "You do not own this application.", 403);
  }
  if (application.status !== "ACCEPTED") {
    throw new AuthError(
      "FORBIDDEN",
      "Only accepted shifts can be checked into.",
      403
    );
  }

  if (!canTransitionAttendance(application.attendance?.status, "CHECK_IN")) {
    throw new AuthError(
      "INVALID_STATE",
      "Check-in has already been recorded for this shift.",
      409
    );
  }

  const rawBuffer = await validateAttendancePhoto(payload.photoFile);
  const serverTimestamp = new Date();
  const evidenceHash = computeSha256Hex(rawBuffer);

  // Ensure Attendance record exists to obtain authoritative attendanceId
  const attendanceRecord =
    application.attendance ??
    (await prisma.attendance.create({
      data: {
        applicationId: application.id,
        workerId: user.workerProfile.id,
        status: "NOT_STARTED",
      },
    }));

  const watermarkedBuffer = await burnAttendanceWatermark(rawBuffer, {
    attendanceId: attendanceRecord.id,
    workerName: user.fullName,
    eventType: "CHECK_IN",
    serverTimestamp,
    venueName: application.job.venue,
    latitude: payload.latitude ?? null,
    longitude: payload.longitude ?? null,
  });

  const baseDir = `attendance/${user.workerProfile.id}/${attendanceRecord.id}`;
  const originalPath = `${baseDir}/check-in-original.jpg`;
  const watermarkedPath = `${baseDir}/check-in-watermarked.jpg`;

  await Promise.all([
    uploadPrivateFile(
      STORAGE_BUCKETS.ATTENDANCE,
      originalPath,
      rawBuffer,
      payload.photoFile.type
    ),
    uploadPrivateFile(
      STORAGE_BUCKETS.ATTENDANCE,
      watermarkedPath,
      watermarkedBuffer,
      "image/jpeg"
    ),
  ]);

  const updated = await prisma.attendance.update({
    where: { id: attendanceRecord.id },
    data: {
      status: "CHECKED_IN",
      checkInAt: serverTimestamp,
      checkInImageUrl: watermarkedPath,
      checkInOriginalUrl: originalPath,
      checkInImageHash: evidenceHash,
      checkInLatitude: payload.latitude ?? null,
      checkInLongitude: payload.longitude ?? null,
      checkInVenue: application.job.venue,
    },
  });

  const watermarkedImageUrl = await createSignedFileUrl(
    STORAGE_BUCKETS.ATTENDANCE,
    watermarkedPath
  );

  return {
    attendanceId: updated.id,
    status: updated.status,
    serverTimestamp: serverTimestamp.toISOString(),
    watermarkedImageUrl,
    evidenceHash,
  };
}

export async function submitCheckOut(
  userId: string,
  applicationId: string,
  payload: {
    photoFile: File;
    latitude?: number | null;
    longitude?: number | null;
  }
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { workerProfile: true },
  });

  if (!user || !user.workerProfile) {
    throw new AuthError("FORBIDDEN", "Worker profile not found.", 403);
  }

  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      job: true,
      attendance: true,
    },
  });

  if (!application) {
    throw new AuthError("NOT_FOUND", "Shift application not found.", 404);
  }
  if (application.workerId !== user.workerProfile.id) {
    throw new AuthError("FORBIDDEN", "You do not own this application.", 403);
  }
  if (application.status !== "ACCEPTED") {
    throw new AuthError(
      "FORBIDDEN",
      "Only accepted shifts can be checked out from.",
      403
    );
  }

  const attendanceRecord = application.attendance;
  if (
    !attendanceRecord ||
    !canTransitionAttendance(attendanceRecord.status, "CHECK_OUT") ||
    !attendanceRecord.checkInAt
  ) {
    throw new AuthError(
      "INVALID_STATE",
      "You must check in before checking out.",
      409
    );
  }

  const rawBuffer = await validateAttendancePhoto(payload.photoFile);
  const serverTimestamp = new Date();
  const evidenceHash = computeSha256Hex(rawBuffer);

  const watermarkedBuffer = await burnAttendanceWatermark(rawBuffer, {
    attendanceId: attendanceRecord.id,
    workerName: user.fullName,
    eventType: "CHECK_OUT",
    serverTimestamp,
    venueName: application.job.venue,
    latitude: payload.latitude ?? null,
    longitude: payload.longitude ?? null,
  });

  const baseDir = `attendance/${user.workerProfile.id}/${attendanceRecord.id}`;
  const originalPath = `${baseDir}/check-out-original.jpg`;
  const watermarkedPath = `${baseDir}/check-out-watermarked.jpg`;

  await Promise.all([
    uploadPrivateFile(
      STORAGE_BUCKETS.ATTENDANCE,
      originalPath,
      rawBuffer,
      payload.photoFile.type
    ),
    uploadPrivateFile(
      STORAGE_BUCKETS.ATTENDANCE,
      watermarkedPath,
      watermarkedBuffer,
      "image/jpeg"
    ),
  ]);

  const verifiedHours = calculateVerifiedHours(
    attendanceRecord.checkInAt,
    serverTimestamp
  );

  const updated = await prisma.attendance.update({
    where: { id: attendanceRecord.id },
    data: {
      status: "CHECKED_OUT",
      checkOutAt: serverTimestamp,
      checkOutImageUrl: watermarkedPath,
      checkOutOriginalUrl: originalPath,
      checkOutImageHash: evidenceHash,
      checkOutLatitude: payload.latitude ?? null,
      checkOutLongitude: payload.longitude ?? null,
      checkOutVenue: application.job.venue,
      verifiedHours: new Prisma.Decimal(verifiedHours),
      verificationStatus: "PENDING",
    },
  });

  const watermarkedImageUrl = await createSignedFileUrl(
    STORAGE_BUCKETS.ATTENDANCE,
    watermarkedPath
  );

  return {
    attendanceId: updated.id,
    status: updated.status,
    serverTimestamp: serverTimestamp.toISOString(),
    watermarkedImageUrl,
    evidenceHash,
    verifiedHours,
  };
}

export async function listJobAttendanceForEmployer(
  employerUserId: string,
  jobId: string,
  employerProfileId?: string
): Promise<{
  job: {
    id: string;
    title: string;
    venue: string;
    startAt: string;
    endAt: string;
  };
  items: PicAttendanceItemDto[];
}> {
  let resolvedEmployerId = employerProfileId;
  if (!resolvedEmployerId) {
    const employer = await prisma.employerProfile.findUnique({
      where: { userId: employerUserId },
      select: { id: true },
    });

    if (!employer) {
      throw new AuthError("FORBIDDEN", "Employer profile required.", 403);
    }
    resolvedEmployerId = employer.id;
  }

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    relationLoadStrategy: "join",
    include: {
      employer: { select: { companyName: true } },
      applications: {
        where: { status: "ACCEPTED" },
        include: {
          worker: {
            include: {
              user: { select: { fullName: true } },
            },
          },
          attendance: true,
        },
        orderBy: { appliedAt: "asc" },
      },
    },
  });

  if (!job) {
    throw new AuthError("NOT_FOUND", "Job not found.", 404);
  }

  if (job.employerId !== resolvedEmployerId) {
    throw new AuthError("FORBIDDEN", "You do not own this job.", 403);
  }

  const imagePaths = job.applications.flatMap((app) => [
    app.attendance?.checkInImageUrl ?? "",
    app.attendance?.checkOutImageUrl ?? "",
  ]);
  const signedUrlMap = await createSignedFileUrls(STORAGE_BUCKETS.ATTENDANCE, imagePaths);

  const items: PicAttendanceItemDto[] = await Promise.all(
    job.applications.map(async (app) => {
      const detail = await toAttendanceDetailDto(
        {
          id: app.id,
          job: {
            id: job.id,
            title: job.title,
            venue: job.venue,
            startAt: job.startAt,
            endAt: job.endAt,
            employer: job.employer,
          },
          attendance: app.attendance,
        },
        { includeSignedUrls: true, signedUrlMap }
      );

      return {
        ...detail,
        workerId: app.worker.id,
        workerName: app.worker.user.fullName,
        workerHeadline: app.worker.headline,
      };
    })
  );

  return {
    job: {
      id: job.id,
      title: job.title,
      venue: job.venue,
      startAt: job.startAt.toISOString(),
      endAt: job.endAt.toISOString(),
    },
    items,
  };
}

async function updatePicVerification(
  employerUserId: string,
  attendanceId: string,
  decision: "VERIFIED" | "FLAGGED",
  note?: string
) {
  const employer = await prisma.employerProfile.findUnique({
    where: { userId: employerUserId },
    select: { id: true },
  });

  if (!employer) {
    throw new AuthError("FORBIDDEN", "Employer profile required.", 403);
  }

  const attendance = await prisma.attendance.findUnique({
    where: { id: attendanceId },
    include: {
      application: {
        include: {
          job: { select: { employerId: true } },
        },
      },
    },
  });

  if (!attendance) {
    throw new AuthError("NOT_FOUND", "Attendance record not found.", 404);
  }

  if (attendance.application.job.employerId !== employer.id) {
    throw new AuthError(
      "FORBIDDEN",
      "You are not authorized to verify attendance for this job.",
      403
    );
  }

  const updated = await prisma.attendance.update({
    where: { id: attendanceId },
    data: {
      status: decision === "VERIFIED" ? "VERIFIED" : "FLAGGED_FOR_REVIEW",
      verificationStatus: decision,
      verifiedByUserId: employerUserId,
      verifiedAt: new Date(),
      verificationNote: note?.trim() || null,
    },
  });

  return {
    attendanceId: updated.id,
    status: updated.status,
    verificationStatus: updated.verificationStatus,
    verifiedAt: updated.verifiedAt?.toISOString() ?? null,
    verificationNote: updated.verificationNote,
  };
}

export async function verifyAttendance(
  employerUserId: string,
  attendanceId: string,
  note?: string
) {
  return updatePicVerification(employerUserId, attendanceId, "VERIFIED", note);
}

export async function flagAttendance(
  employerUserId: string,
  attendanceId: string,
  note?: string
) {
  return updatePicVerification(employerUserId, attendanceId, "FLAGGED", note);
}
