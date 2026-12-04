"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Loader2,
  UserCheck,
} from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { Input } from "@/frontend/components/ui/input";
import { ApiClientError, apiClient } from "@/frontend/lib/api-client";
import { cn } from "@/frontend/lib/utils";
import {
  registerSchema,
  type AuthUserDto,
  type UserRoleValue,
} from "@/shared/validations/auth";

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  companyName?: string;
}

export function RegisterForm() {
  const router = useRouter();
  const [role, setRole] = useState<UserRoleValue>("WORKER");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = registerSchema.safeParse({
      fullName,
      email,
      password,
      role,
      companyName: role === "EMPLOYER" ? companyName : undefined,
    });

    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "fullName" && !nextErrors.fullName) {
          nextErrors.fullName = issue.message;
        }
        if (key === "email" && !nextErrors.email) {
          nextErrors.email = issue.message;
        }
        if (key === "password" && !nextErrors.password) {
          nextErrors.password = issue.message;
        }
        if (key === "companyName" && !nextErrors.companyName) {
          nextErrors.companyName = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const { user } = await apiClient<{ user: AuthUserDto }>(
        "/api/auth/register",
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
        setFormError("Unable to create your account right now. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full rounded-[20px] border border-[#e5e7eb] bg-white p-6 sm:p-8">
      <div className="mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">
          CREATE ACCOUNT
        </p>
        <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b]">
          Join JomParttime
        </h1>
        <p className="mt-1.5 text-sm text-[#6b7280]">
          Choose your role to start building verified part-time work history or
          hiring reliable crew.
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
          <span className="mb-2 block text-sm font-medium text-[#111827]">
            I am joining as a
          </span>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setRole("WORKER");
                setFieldErrors((prev) => ({ ...prev, companyName: undefined }));
              }}
              aria-pressed={role === "WORKER"}
              className={cn(
                "flex min-h-[44px] flex-col items-start rounded-2xl border p-4 text-left transition-colors",
                role === "WORKER"
                  ? "border-[#1d4ed8] bg-[#eff6ff]"
                  : "border-[#e5e7eb] bg-white hover:border-[#d1d5db]"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#1d4ed8] text-white">
                  <UserCheck className="h-4 w-4" />
                </span>
                {role === "WORKER" && (
                  <span className="rounded-full bg-[#dcfce7] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803d]">
                    Selected
                  </span>
                )}
              </div>
              <span className="mt-3 text-sm font-semibold text-[#09090b]">
                Part-Timer / Crew
              </span>
              <span className="mt-0.5 text-xs text-[#6b7280]">
                ComCard AI, conflict-free calendar &amp; Work Passport
              </span>
            </button>

            <button
              type="button"
              onClick={() => setRole("EMPLOYER")}
              aria-pressed={role === "EMPLOYER"}
              className={cn(
                "flex min-h-[44px] flex-col items-start rounded-2xl border p-4 text-left transition-colors",
                role === "EMPLOYER"
                  ? "border-[#1d4ed8] bg-[#eff6ff]"
                  : "border-[#e5e7eb] bg-white hover:border-[#d1d5db]"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#09090b] text-white">
                  <Briefcase className="h-4 w-4" />
                </span>
                {role === "EMPLOYER" && (
                  <span className="rounded-full bg-[#dcfce7] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803d]">
                    Selected
                  </span>
                )}
              </div>
              <span className="mt-3 text-sm font-semibold text-[#09090b]">
                Employer / Event PIC
              </span>
              <span className="mt-0.5 text-xs text-[#6b7280]">
                Post shifts, review applicants &amp; verify attendance
              </span>
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="register-fullname"
            className="mb-1.5 block text-sm font-medium text-[#111827]"
          >
            Full name
          </label>
          <Input
            id="register-fullname"
            type="text"
            autoComplete="name"
            placeholder="e.g., Daniel Tan Wei Ming"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            aria-invalid={Boolean(fieldErrors.fullName)}
            className="h-11 rounded-xl border-[#e5e7eb] bg-white text-sm text-[#111827] placeholder:text-[#9ca3af]"
          />
          {fieldErrors.fullName && (
            <p className="mt-1.5 text-xs text-[#dc2626]">
              {fieldErrors.fullName}
            </p>
          )}
        </div>

        {role === "EMPLOYER" && (
          <div>
            <label
              htmlFor="register-company"
              className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#111827]"
            >
              <Building2 className="h-4 w-4 text-[#6b7280]" />
              Company or agency name
            </label>
            <Input
              id="register-company"
              type="text"
              autoComplete="organization"
              placeholder="e.g., KL Events & Experiential Sdn Bhd"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              aria-invalid={Boolean(fieldErrors.companyName)}
              className="h-11 rounded-xl border-[#e5e7eb] bg-white text-sm text-[#111827] placeholder:text-[#9ca3af]"
            />
            {fieldErrors.companyName && (
              <p className="mt-1.5 text-xs text-[#dc2626]">
                {fieldErrors.companyName}
              </p>
            )}
          </div>
        )}

        <div>
          <label
            htmlFor="register-email"
            className="mb-1.5 block text-sm font-medium text-[#111827]"
          >
            Email address
          </label>
          <Input
            id="register-email"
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
            htmlFor="register-password"
            className="mb-1.5 block text-sm font-medium text-[#111827]"
          >
            Password
          </label>
          <Input
            id="register-password"
            type="password"
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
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
          className="mt-2 h-11 w-full rounded-full bg-[#1d4ed8] px-5 text-sm font-semibold text-white hover:bg-[#1e40af]"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating account...
            </>
          ) : (
            <>
              Create {role === "EMPLOYER" ? "Employer" : "Worker"} Account
              <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[#6b7280]">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-[#1d4ed8] hover:text-[#1e40af] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
