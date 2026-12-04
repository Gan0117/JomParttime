import "server-only";
import { UserRole } from "@prisma/client";
import { prisma } from "@/backend/db/prisma";
import { AuthError, type CurrentUser } from "@/backend/auth/session";

export function assertWorkerProfile(user: CurrentUser) {
  if (user.role !== UserRole.WORKER || !user.workerProfile) {
    throw new AuthError("FORBIDDEN", "Worker profile required.", 403);
  }
  return user.workerProfile;
}

export function assertEmployerProfile(user: CurrentUser) {
  if (user.role !== UserRole.EMPLOYER || !user.employerProfile) {
    throw new AuthError("FORBIDDEN", "Employer profile required.", 403);
  }
  return user.employerProfile;
}

export async function assertJobOwner(jobId: string, employerId: string) {
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { id: true, employerId: true },
  });

  if (!job) {
    throw new AuthError("NOT_FOUND", "Job not found.", 404);
  }

  if (job.employerId !== employerId) {
    throw new AuthError("FORBIDDEN", "You do not own this job.", 403);
  }

  return job;
}

export async function assertApplicationWorkerOwner(
  applicationId: string,
  workerId: string
) {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: { id: true, workerId: true, jobId: true, status: true },
  });

  if (!application) {
    throw new AuthError("NOT_FOUND", "Application not found.", 404);
  }

  if (application.workerId !== workerId) {
    throw new AuthError("FORBIDDEN", "You do not own this application.", 403);
  }

  return application;
}

export async function assertCaptureOwner(captureId: string, workerId: string) {
  const capture = await prisma.jobCapture.findUnique({
    where: { id: captureId },
    select: { id: true, workerId: true },
  });

  if (!capture) {
    throw new AuthError("NOT_FOUND", "Job capture not found.", 404);
  }

  if (capture.workerId !== workerId) {
    throw new AuthError("FORBIDDEN", "You do not own this job capture.", 403);
  }

  return capture;
}
