-- AlterTable
ALTER TABLE "Application" ADD COLUMN     "cancelRequestReason" TEXT,
ADD COLUMN     "cancelRequestStatus" TEXT,
ADD COLUMN     "cancelRequestedAt" TIMESTAMP(3),
ADD COLUMN     "cancelRequestedBy" "UserRole";
