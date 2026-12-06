import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser, type CurrentUser } from "@/backend/auth/session";
import { listWorkerCaptures } from "@/backend/services/capture.service";
import {
  getEmployerTelegramStatus,
  listEmployerBotJobs,
} from "@/backend/services/employer-bot.service";
import { getWorkerTelegramStatus } from "@/backend/services/telegram.service";
import { ChatCaptureInput } from "@/frontend/components/bot/ChatCaptureInput";
import { EmployerBotWorkspace } from "@/frontend/components/bot/EmployerBotWorkspace";
import { PageSkeleton } from "@/frontend/components/layout/PageSkeleton";

export const dynamic = "force-dynamic";

async function BotContent({ user }: { user: CurrentUser }) {
  if (user.role === "EMPLOYER") {
    const [telegram, jobs] = await Promise.all([
      getEmployerTelegramStatus(user.id, user.employerProfile),
      listEmployerBotJobs(user.id, user.employerProfile?.id),
    ]);

    return (
      <main className="bg-white">
        <EmployerBotWorkspace
          companyName={user.employerProfile?.companyName ?? user.fullName}
          initialTelegram={telegram}
          initialJobs={jobs}
        />
      </main>
    );
  }

  const [captures, telegramStatus] = await Promise.all([
    listWorkerCaptures(user.id, user.workerProfile?.id),
    getWorkerTelegramStatus(user.id, user.workerProfile),
  ]);

  return (
    <main className="bg-white">
      <ChatCaptureInput
        initialCaptures={captures}
        initialTelegramStatus={telegramStatus}
      />
    </main>
  );
}

export default async function BotPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <Suspense fallback={<PageSkeleton variant="list" maxWidth="max-w-4xl" />}>
      <BotContent user={user} />
    </Suspense>
  );
}
