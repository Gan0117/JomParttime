-- CreateEnum
CREATE TYPE "ReviewModerationStatus" AS ENUM ('NONE', 'PENDING', 'UPHELD', 'REMOVED');

-- AlterTable
ALTER TABLE "Review" ADD COLUMN     "moderatedAt" TIMESTAMP(3),
ADD COLUMN     "moderatedByUserId" TEXT,
ADD COLUMN     "moderationNote" TEXT,
ADD COLUMN     "moderationStatus" "ReviewModerationStatus" NOT NULL DEFAULT 'NONE',
ADD COLUMN     "reportReason" TEXT,
ADD COLUMN     "reportedAt" TIMESTAMP(3),
ADD COLUMN     "reportedByUserId" TEXT;

-- AlterTable
ALTER TABLE "WorkerProfile" ADD COLUMN     "passportShowHistory" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "passportShowReviews" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "passportShowSkills" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "Review_moderationStatus_idx" ON "Review"("moderationStatus");
