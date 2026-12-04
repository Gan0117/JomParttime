import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth/session";
import { listWorkerCaptures } from "@/backend/services/capture.service";
import {
  getEmployerTelegramStatus,
  listEmployerBotJobs,
} from "@/backend/services/employer-bot.service";
import { getWorkerTelegramStatus } from "@/backend/services/telegram.service";
import { ChatCaptureInput } from "@/frontend/components/bot/ChatCaptureInput";
import { EmployerBotWorkspace } from "@/frontend/components/bot/EmployerBotWorkspace";

export const dynamic = "force-dynamic";

export default async function BotPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role === "EMPLOYER") {
    const [telegram, jobs] = await Promise.all([
      getEmployerTelegramStatus(user.id),
      listEmployerBotJobs(user.id),
    ]);

    return (
      <main className="min-h-screen bg-white">
        <EmployerBotWorkspace
          companyName={user.employerProfile?.companyName ?? user.fullName}
          initialTelegram={telegram}
          initialJobs={jobs}
        />
      </main>
    );
  }

  const [captures, telegramStatus] = await Promise.all([
    listWorkerCaptures(user.id),
    getWorkerTelegramStatus(user.id),
  ]);

  return (
    <main className="min-h-screen bg-white">
      <ChatCaptureInput
        initialCaptures={captures}
        initialTelegramStatus={telegramStatus}
      />
    </main>
  );
}
