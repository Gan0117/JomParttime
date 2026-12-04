import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth/session";
import { AppShell } from "@/frontend/components/layout/AppShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <AppShell
      user={{
        role: user.role,
        fullName: user.fullName,
        companyName: user.employerProfile?.companyName ?? null,
      }}
    >
      {children}
    </AppShell>
  );
}
