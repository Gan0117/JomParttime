// Temporary redirect until P2 merges the Landing Page (feature/p2-layout). Safe for P2 to overwrite.
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth/session";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    redirect("/login");
  }

  if (user.role === "WORKER") {
    redirect("/calendar");
  }

  redirect("/login");
}
