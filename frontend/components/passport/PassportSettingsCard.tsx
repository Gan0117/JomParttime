"use client";

import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { Check, Copy, ExternalLink, Eye, EyeOff, Link2 } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/frontend/components/ui/switch";
import { apiClient, ApiClientError } from "@/frontend/lib/api-client";
import type { PassportVisibilitySettings } from "@/shared/validations/passport";

type SectionKey = keyof PassportVisibilitySettings;

const SECTION_TOGGLES: Array<{
  key: SectionKey;
  label: string;
  description: string;
}> = [
  {
    key: "showSkills",
    label: "Show Skills & Languages",
    description: "Display your listed skills and spoken languages on your public link.",
  },
  {
    key: "showReviews",
    label: "Show Reviews & Endorsements",
    description: "Display written employer feedback, endorsement tags, and star breakdown.",
  },
  {
    key: "showHistory",
    label: "Show Verified Shift History",
    description: "Display verified shift timeline, monthly hours, categories, and experience map.",
  },
];

export function PassportSettingsCard({
  isPublic,
  visibility,
  publicPath,
}: {
  isPublic: boolean;
  visibility: PassportVisibilitySettings;
  publicPath: string;
}) {
  const router = useRouter();
  const [visible, setVisible] = useState(isPublic);
  const [sections, setSections] = useState<PassportVisibilitySettings>(visibility);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  async function toggle(next: boolean) {
    setVisible(next);
    setSaving(true);
    try {
      await apiClient("/api/passport/settings", {
        method: "PATCH",
        body: JSON.stringify({ isPassportPublic: next }),
      });
            toast.success(next ? "Your passport is now public." : "Your passport is now private.");
      startTransition(() => router.refresh());
    } catch (error) {
      setVisible(!next);
      toast.error(error instanceof ApiClientError ? error.message : "Unable to update visibility.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleSection(key: SectionKey, next: boolean) {
    const prev = sections[key];
    setSections((curr) => ({ ...curr, [key]: next }));
    setSaving(true);
    try {
      await apiClient("/api/passport/settings", {
        method: "PATCH",
        body: JSON.stringify({ [key]: next }),
      });
      const label = SECTION_TOGGLES.find((item) => item.key === key)?.label ?? "Section";
            toast.success(next ? `${label} enabled.` : `${label} hidden from public view.`);
      startTransition(() => router.refresh());
    } catch (error) {
      setSections((curr) => ({ ...curr, [key]: prev }));
      toast.error(error instanceof ApiClientError ? error.message : "Unable to update section visibility.");
    } finally {
      setSaving(false);
    }
  }

  async function copy() {
    const url = `${window.location.origin}${publicPath}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Passport link copied.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed. Select the link and copy it manually.");
    }
  }

  return (
    <section className="rounded-[20px] border border-[#e5e7eb] p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-[#111827]">
            {visible ? <Eye className="h-4 w-4 text-[#15803d]" /> : <EyeOff className="h-4 w-4 text-[#6b7280]" />}
            Public visibility
          </p>
          <p className="mt-1 text-[13px] text-[#6b7280]">
            {visible
              ? "Anyone with the link can view your verified record. Contact details are never shown."
              : "Your passport link shows \"not available\" until you turn this back on."}
          </p>
        </div>
        <Switch checked={visible} onCheckedChange={toggle} disabled={saving} aria-label="Make passport public" />
      </div>

      <div className="mt-4 space-y-3 border-t border-[#e5e7eb] pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">
          Public section controls
        </p>
        {SECTION_TOGGLES.map((item) => (
          <div key={item.key} className="flex items-start justify-between gap-4">
            <div className={`min-w-0 flex-1 ${!visible ? "opacity-50" : ""}`}>
              <p className="text-[13px] font-medium text-[#111827]">{item.label}</p>
              <p className="text-[12px] text-[#6b7280]">{item.description}</p>
            </div>
            <Switch
              checked={sections[item.key]}
              onCheckedChange={(next) => toggleSection(item.key, next)}
              disabled={!visible || saving}
              aria-label={item.label}
            />
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#e5e7eb] bg-[#f3f4f6] px-3 py-2">
        <Link2 className="h-3.5 w-3.5 shrink-0 text-[#6b7280]" />
        <span className="min-w-0 truncate font-mono text-[12px] text-[#374151]" title={publicPath}>{publicPath}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copy}
          disabled={!visible}
          className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#1d4ed8] px-4 text-sm font-semibold text-white disabled:bg-[#f3f4f6] disabled:text-[#6b7280]"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          Copy Passport Link
        </button>
        {visible ? (
          <a
            href={publicPath}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[#e5e7eb] px-4 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
          >
            <ExternalLink className="h-4 w-4" />
            Preview
          </a>
        ) : null}
      </div>
    </section>
  );
}
