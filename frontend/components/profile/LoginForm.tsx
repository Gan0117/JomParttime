"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { Input } from "@/frontend/components/ui/input";
import { ApiClientError, apiClient } from "@/frontend/lib/api-client";
import { loginSchema, type AuthUserDto } from "@/shared/validations/auth";

interface FieldErrors {
  email?: string;
  password?: string;
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "email" && !nextErrors.email) {
          nextErrors.email = issue.message;
        }
        if (key === "password" && !nextErrors.password) {
          nextErrors.password = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const { user } = await apiClient<{ user: AuthUserDto }>(
        "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify(parsed.data),
        }
      );

      const destination =
        user.role === "EMPLOYER" ? "/employer/profile" : "/profile";
      router.push(destination);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setFormError(error.message);
      } else {
        setFormError("Unable to sign in right now. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full rounded-[20px] border border-[#e5e7eb] bg-white p-6 sm:p-8">
      <div className="mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">
          SIGN IN
        </p>
        <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b]">
          Welcome back to JomParttime
        </h1>
        <p className="mt-1.5 text-sm text-[#6b7280]">
          Access your shifts, conflict-free calendar, and verified Work Passport.
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-[#fecaca] bg-[#fee2e2] px-4 py-3 text-sm text-[#b91c1c]"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-sm font-medium text-[#111827]"
          >
            Email address
          </label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            className="h-11 rounded-xl border-[#e5e7eb] bg-white text-sm text-[#111827] placeholder:text-[#9ca3af]"
          />
          {fieldErrors.email && (
            <p className="mt-1.5 text-xs text-[#dc2626]">{fieldErrors.email}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-sm font-medium text-[#111827]"
          >
            Password
          </label>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            className="h-11 rounded-xl border-[#e5e7eb] bg-white text-sm text-[#111827] placeholder:text-[#9ca3af]"
          />
          {fieldErrors.password && (
            <p className="mt-1.5 text-xs text-[#dc2626]">
              {fieldErrors.password}
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 h-11 w-full rounded-full bg-[#09090b] px-5 text-sm font-semibold text-white hover:bg-[#18181b]"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign In
              <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <div className="mt-6 flex items-center gap-2 rounded-lg border border-[#e5e7eb] bg-[#f3f4f6] px-3 py-2 text-xs text-[#374151]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#1d4ed8]" />
        <span>
          Your Work. Your Word. Your Reputation. — Protected by role-based access.
        </span>
      </div>

      <p className="mt-6 text-center text-sm text-[#6b7280]">
        New to JomParttime?{" "}
        <Link
          href="/register"
          className="font-semibold text-[#1d4ed8] hover:text-[#1e40af] hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
