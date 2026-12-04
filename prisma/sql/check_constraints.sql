-- JomParttime PostgreSQL CHECK Constraints (SRS v2.0 Section 13.4)
-- Apply after initial Prisma migration when live DATABASE_URL is connected.

ALTER TABLE "Review"
ADD CONSTRAINT "review_rating_range"
CHECK ("rating" >= 1 AND "rating" <= 5);

ALTER TABLE "Job"
ADD CONSTRAINT "job_valid_time_range"
CHECK ("endAt" > "startAt");

ALTER TABLE "JobCapture"
ADD CONSTRAINT "capture_valid_time_range"
CHECK (
  "startAt" IS NULL
  OR "endAt" IS NULL
  OR "endAt" > "startAt"
);
