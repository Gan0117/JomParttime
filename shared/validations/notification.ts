/**
 * In-app notification feed (REQUIREMENTS.md FR-10.1–10.4, FR-03.9).
 *
 * Notifications are derived on read from persisted Application, Attendance,
 * Review and calendar records, so no notification table or queue is needed
 * (FR-10 allows "persisted records and client-side polling" for the MVP).
 * Read state is kept per browser as the set of item ids the user has seen.
 */
export type NotificationKind =
  | "APPLICATION_ACCEPTED"
  | "APPLICATION_REJECTED"
  | "APPLICATION_RECEIVED"
  | "APPLICATION_WITHDRAWN"
  | "SHIFT_REMINDER"
  | "SCHEDULE_CONFLICT"
  | "ATTENDANCE_VERIFIED"
  | "ATTENDANCE_FLAGGED"
  | "ATTENDANCE_AWAITING_VERIFICATION"
  | "REVIEW_RECEIVED";

/** Status tone; the UI always pairs it with an icon and a text label. */
export type NotificationTone = "verified" | "pending" | "conflict" | "neutral" | "info";

export interface NotificationItem {
  /** Stable per event, so the same event never shows twice. */
  id: string;
  kind: NotificationKind;
  tone: NotificationTone;
  title: string;
  body: string;
  /** ISO time the event happened (used for ordering and unread state). */
  at: string;
  href: string;
}

export interface NotificationFeedDto {
  generatedAt: string;
  items: NotificationItem[];
}
