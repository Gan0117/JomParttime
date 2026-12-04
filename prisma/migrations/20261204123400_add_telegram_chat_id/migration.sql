-- AlterTable
ALTER TABLE "WorkerProfile" ADD COLUMN     "telegramChatId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "WorkerProfile_telegramChatId_key" ON "WorkerProfile"("telegramChatId");

