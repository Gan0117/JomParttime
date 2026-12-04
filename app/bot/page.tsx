import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth/session";
import { listWorkerCaptures } from "@/backend/services/capture.service";
import { ChatCaptureInput } from "@/frontend/components/bot/ChatCaptureInput";

export const dynamic = "force-dynamic";

export default async function BotPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "WORKER") {
    redirect("/employer/profile");
  }

  const captures = await listWorkerCaptures(user.id);

  return (
    <main className="min-h-screen bg-white">
      <ChatCaptureInput initialCaptures={captures} />
    </main>
  );
}
