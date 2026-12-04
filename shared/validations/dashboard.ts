import type { ReviewDto } from "@/shared/validations/review";
import type { CalendarEventDto } from "@/shared/validations/calendar";
import type { PassportCompletion } from "@/shared/lib/passport-rules";
import type { DayBucket, MonthBucket } from "@/shared/lib/viz-math";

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
  attendanceStatus: string | null;
}

export interface AttendanceReminderItem {
  applicationId: string;
  jobTitle: string;
  venue: string;
  startAt: string;
  endAt: string;
  action: "CHECK_IN" | "CHECK_OUT";
}

export interface DashboardTimelineItem {
  id: string;
  title: string;
  subtitle: string | null;
  startAt: string;
  endAt: string;
  kind: "confirmed" | "external" | "conflict" | "pending";
  href: string | null;
}

export interface WorkerDashboardDto {
  /** Server clock when the DTO was built; drives the timeline "Now" marker so SSR and hydration agree. */
  generatedAt: string;
  timelineStart: string;
  timeline: DashboardTimelineItem[];
  monthlyHours: MonthBucket[];
  applicationMix: { pending: number; accepted: number; rejected: number; withdrawn: number };
  reputation: { averageRating: number | null; totalReviews: number };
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
  funnel: { applied: number; pending: number; accepted: number; checkedOut: number; verified: number; reviewed: number };
  applicationsByDay: DayBucket[];
  ratingDistribution: Array<{ stars: number; count: number }>;
  averageReceived: number | null;
}
