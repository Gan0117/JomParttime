export const APP_NAME = "JomParttime" as const;

export const MALAYSIA_TIMEZONE = "Asia/Kuala_Lumpur" as const;

export const CURRENCY_MYR = "MYR" as const;

export const STORAGE_BUCKETS = {
  COMCARDS: "comcards",
  ATTENDANCE: "attendance",
} as const;

/**
 * Predefined endorsement tags for PIC / Employer -> Worker reviews
 * (REQUIREMENTS.md §17.1 / FR-07.5)
 */
export const PIC_TO_WORKER_ENDORSEMENT_TAGS = [
  "Punctual",
  "Zero FFK",
  "Proactive",
  "Professional",
  "Good Communication",
  "Team Player",
  "Fast Learner",
  "Reliable",
] as const;

/**
 * Predefined endorsement tags for Worker -> PIC / Employer reviews
 * (REQUIREMENTS.md §17.1 / FR-07.5)
 */
export const WORKER_TO_PIC_ENDORSEMENT_TAGS = [
  "Prompt Payment",
  "Clear Briefing",
  "Accurate Job Info",
  "Professional",
  "Responsive PIC",
  "Organised Event",
  "Fair Treatment",
] as const;

export type PicToWorkerEndorsementTag =
  (typeof PIC_TO_WORKER_ENDORSEMENT_TAGS)[number];

export type WorkerToPicEndorsementTag =
  (typeof WORKER_TO_PIC_ENDORSEMENT_TAGS)[number];
