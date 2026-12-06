"use client";

import { useRouter } from "next/navigation";
import { startTransition, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/frontend/components/ui/input";
import { Textarea } from "@/frontend/components/ui/textarea";
import { AvatarUpload } from "@/frontend/components/profile/AvatarUpload";
import { apiClient, ApiClientError } from "@/frontend/lib/api-client";
import type { EmployerProfileDto } from "@/shared/validations/job";

const fieldClass = "h-11 rounded-xl border-[#e5e7eb] shadow-none";
const labelClass = "text-sm font-medium text-[#111827]";

export function EmployerProfileForm({
  profile,
  initialAvatarUrl = null,
}: {
  profile: EmployerProfileDto;
  initialAvatarUrl?: string | null;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: profile.fullName,
    companyName: profile.companyName,
    industry: profile.industry ?? "",
    phone: profile.phone ?? "",
    website: profile.website ?? "",
    description: profile.description ?? "",
  });

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await apiClient("/api/profile/employer", { method: "PUT", body: JSON.stringify(form) });
            toast.success("Company profile saved.");
      startTransition(() => router.refresh());
    } catch (error) {
      toast.error(error instanceof ApiClientError ? error.message : "Unable to save profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <AvatarUpload name={form.companyName || form.fullName} initialAvatarUrl={initialAvatarUrl} />
      <form onSubmit={onSubmit} className="space-y-5 rounded-2xl border border-[#e5e7eb] bg-white p-4 sm:p-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className={labelClass}>Company name *</span>
          <Input required value={form.companyName} onChange={(e) => set("companyName", e.target.value)} className={fieldClass} />
        </label>
        <label className="space-y-1.5">
          <span className={labelClass}>Industry</span>
          <Input value={form.industry} onChange={(e) => set("industry", e.target.value)} placeholder="e.g. Events & Exhibitions" className={fieldClass} />
        </label>
        <label className="space-y-1.5">
          <span className={labelClass}>PIC name *</span>
          <Input required value={form.fullName} onChange={(e) => set("fullName", e.target.value)} className={fieldClass} />
        </label>
        <label className="space-y-1.5">
          <span className={labelClass}>PIC phone (WhatsApp)</span>
          <Input type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="012-345 6789" className={fieldClass} />
        </label>
        <label className="space-y-1.5 sm:col-span-2">
          <span className={labelClass}>Website</span>
          <Input type="url" value={form.website} onChange={(e) => set("website", e.target.value)} placeholder="https://" className={fieldClass} />
        </label>
      </div>
      <label className="block space-y-1.5">
        <span className={labelClass}>About the company</span>
        <Textarea rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} className="rounded-xl border-[#e5e7eb] shadow-none" />
      </label>
      <p className="text-xs text-[#6b7280]">
        Account email: <span className="font-mono">{profile.email}</span>. Your phone is never shown on public pages.
      </p>
      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#09090b] px-6 text-sm font-semibold text-white disabled:bg-[#f3f4f6] disabled:text-[#9ca3af]">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Save Profile
        </button>
      </div>
    </form>
    </div>
  );
}
