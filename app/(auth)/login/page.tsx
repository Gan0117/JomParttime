import Link from "next/link";
import { LoginForm } from "@/frontend/components/profile/LoginForm";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-white px-4 py-8 sm:px-6 sm:py-16">
      <div className="mx-auto flex w-full max-w-md flex-col items-center">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-[#09090b]"
        >
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#1d4ed8]" />
          <span className="font-heading text-lg font-bold tracking-tight">
            JomParttime
          </span>
        </Link>

        <LoginForm />
      </div>
    </main>
  );
}
