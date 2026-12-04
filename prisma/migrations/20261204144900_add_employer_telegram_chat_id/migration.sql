-- AlterTable
ALTER TABLE "EmployerProfile" ADD COLUMN     "telegramChatId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "EmployerProfile_telegramChatId_key" ON "EmployerProfile"("telegramChatId");
