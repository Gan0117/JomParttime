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
import { AppShell } from "@/frontend/components/layout/AppShell";

export const dynamic = "force-dynamic";

export default async function BotPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const shellUser = {
    role: user.role,
    fullName: user.fullName,
    companyName: user.employerProfile?.companyName ?? null,
  };

  if (user.role === "EMPLOYER") {
    const [telegram, jobs] = await Promise.all([
      getEmployerTelegramStatus(user.id, user.employerProfile),
      listEmployerBotJobs(user.id, user.employerProfile?.id),
    ]);

    return (
      <AppShell user={shellUser}>
        <main className="bg-white">
          <EmployerBotWorkspace
            companyName={user.employerProfile?.companyName ?? user.fullName}
            initialTelegram={telegram}
            initialJobs={jobs}
          />
        </main>
      </AppShell>
    );
  }

  const [captures, telegramStatus] = await Promise.all([
    listWorkerCaptures(user.id, user.workerProfile?.id),
    getWorkerTelegramStatus(user.id, user.workerProfile),
  ]);

  return (
    <AppShell user={shellUser}>
      <main className="bg-white">
        <ChatCaptureInput
          initialCaptures={captures}
          initialTelegramStatus={telegramStatus}
        />
      </main>
    </AppShell>
  );
}
