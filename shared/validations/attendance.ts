import { z } from "zod";
import type {
  AttendanceStatusValue,
  AttendanceVerificationStatusValue,
} from "@/shared/lib/attendance-math";

export const picReviewNoteSchema = z.object({
  note: z
    .string()
    .trim()
    .max(500, "Verification note must be at most 500 characters.")
    .optional(),
});

export interface AttendanceDetailDto {
  id: string | null;
  applicationId: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  venue: string;
  startAt: string;
  endAt: string;
  status: AttendanceStatusValue;
  verificationStatus: AttendanceVerificationStatusValue;
  checkInAt: string | null;
  checkOutAt: string | null;
  checkInSignedUrl: string | null;
  checkOutSignedUrl: string | null;
  checkInLatitude: number | null;
  checkInLongitude: number | null;
  checkOutLatitude: number | null;
  checkOutLongitude: number | null;
  checkInVenue: string | null;
  checkOutVenue: string | null;
  checkInImageHash: string | null;
  checkOutImageHash: string | null;
  verifiedHours: number | null;
  verificationNote: string | null;
  verifiedAt: string | null;
}

export interface PicAttendanceItemDto extends AttendanceDetailDto {
  workerId: string;
  workerName: string;
  workerHeadline: string | null;
}
