import { getCurrentUser } from "@/backend/auth/session";
import { LandingPage } from "@/frontend/components/layout/LandingPage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Public page: an auth/DB hiccup must never block the landing page.
  const user = await getCurrentUser().catch(() => null);

  return <LandingPage signedInName={user?.fullName ?? null} />;
}
