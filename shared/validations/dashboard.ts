import type { ReviewDto } from "@/shared/validations/review";
import type { CalendarEventDto } from "@/shared/validations/calendar";
import type { PassportCompletion } from "@/shared/lib/passport-rules";

/**
 * Role dashboard DTOs (P2-T4, SRS §15.5 / §15.6).
 * Added by P2 as a new file; P1 owns `shared/*` (see team_log.md).
 */

export interface DashboardApplicationItem {
  applicationId: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  startAt: string;
  endAt: string;
  status: string;
  updatedAt: string;
}

export interface AttendanceReminderItem {
  applicationId: string;
  jobTitle: string;
  venue: string;
  startAt: string;
  endAt: string;
  action: "CHECK_IN" | "CHECK_OUT";
}

export interface WorkerDashboardDto {
  upcomingShifts: CalendarEventDto[];
  conflicts: CalendarEventDto[];
  pendingApplications: DashboardApplicationItem[];
  recentUpdates: DashboardApplicationItem[];
  reminders: AttendanceReminderItem[];
  stats: {
    confirmedCommitments: number;
    pendingApplications: number;
    verifiedHours: number;
    completedShifts: number;
    reviewsToGive: number;
  };
  passport: { completion: PassportCompletion; isPublic: boolean; publicPath: string };
}

export interface EmployerUpcomingJobItem {
  jobId: string;
  title: string;
  venue: string;
  startAt: string;
  endAt: string;
  status: string;
  requiredWorkers: number;
  acceptedCount: number;
  pendingCount: number;
}

export interface PendingVerificationItem {
  attendanceId: string;
  jobId: string;
  jobTitle: string;
  workerName: string;
  checkOutAt: string | null;
}

export interface EmployerDashboardDto {
  stats: {
    activeJobs: number;
    totalApplications: number;
    pendingApplications: number;
    selectedWorkers: number;
    pendingVerifications: number;
    reviewsToGive: number;
  };
  upcomingJobs: EmployerUpcomingJobItem[];
  pendingVerifications: PendingVerificationItem[];
  recentReviews: ReviewDto[];
}
