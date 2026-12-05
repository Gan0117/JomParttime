"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Save,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { Input } from "@/frontend/components/ui/input";
import { Switch } from "@/frontend/components/ui/switch";
import { Textarea } from "@/frontend/components/ui/textarea";
import { AvatarUpload } from "@/frontend/components/profile/AvatarUpload";
import { ComCardReviewForm } from "@/frontend/components/profile/ComCardReviewForm";
import { ComCardUpload } from "@/frontend/components/profile/ComCardUpload";
import { ApiClientError, apiClient } from "@/frontend/lib/api-client";
import type {
  ComCardExtractionResult,
  WorkerProfileDto,
} from "@/shared/validations/profile";

interface WorkerProfileFormProps {
  initialProfile: WorkerProfileDto;
}

function parseCsvList(raw: string): string[] {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function WorkerProfileForm({ initialProfile }: WorkerProfileFormProps) {
  const [profile, setProfile] = useState<WorkerProfileDto>(initialProfile);
  const [extraction, setExtraction] = useState<ComCardExtractionResult | null>(
    null
  );
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Manual form fields
  const [fullName, setFullName] = useState(initialProfile.fullName);
  const [headline, setHeadline] = useState(initialProfile.headline ?? "");
  const [bio, setBio] = useState(initialProfile.bio ?? "");
  const [phone, setPhone] = useState(initialProfile.phone ?? "");
  const [languagesText, setLanguagesText] = useState(
    initialProfile.languages.join(", ")
  );
  const [skillsText, setSkillsText] = useState(
    initialProfile.skills.join(", ")
  );
  const [heightCm, setHeightCm] = useState(
    initialProfile.heightCm !== null ? String(initialProfile.heightCm) : ""
  );
  const [weightKg, setWeightKg] = useState(
    initialProfile.weightKg !== null ? String(initialProfile.weightKg) : ""
  );
  const [isPassportPublic, setIsPassportPublic] = useState(
    initialProfile.isPassportPublic
  );

  function syncFormFromProfile(updated: WorkerProfileDto) {
    setProfile(updated);
    setFullName(updated.fullName);
    setHeadline(updated.headline ?? "");
    setBio(updated.bio ?? "");
    setPhone(updated.phone ?? "");
    setLanguagesText(updated.languages.join(", "));
    setSkillsText(updated.skills.join(", "));
    setHeightCm(updated.heightCm !== null ? String(updated.heightCm) : "");
    setWeightKg(updated.weightKg !== null ? String(updated.weightKg) : "");
    setIsPassportPublic(updated.isPassportPublic);
  }

  async function handleManualSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError(null);
    setSaveSuccess(null);

    const parsedHeight =
      heightCm.trim().length > 0 ? Number(heightCm.trim()) : null;
    const parsedWeight =
      weightKg.trim().length > 0 ? Number(weightKg.trim()) : null;

    if (
      parsedHeight !== null &&
      (Number.isNaN(parsedHeight) || parsedHeight < 100 || parsedHeight > 250)
    ) {
      setSaveError("Height must be between 100 and 250 cm.");
      return;
    }

    if (
      parsedWeight !== null &&
      (Number.isNaN(parsedWeight) || parsedWeight < 30 || parsedWeight > 250)
    ) {
      setSaveError("Weight must be between 30 and 250 kg.");
      return;
    }

    setIsSaving(true);
    try {
      const { profile: updated } = await apiClient<{
        profile: WorkerProfileDto;
      }>("/api/profile/worker", {
        method: "PUT",
        body: JSON.stringify({
          fullName: fullName.trim(),
          headline: headline.trim() || null,
          bio: bio.trim() || null,
          phone: phone.trim() || null,
          languages: parseCsvList(languagesText),
          skills: parseCsvList(skillsText),
          heightCm: parsedHeight,
          weightKg: parsedWeight,
          isPassportPublic,
        }),
      });

      syncFormFromProfile(updated);
      setSaveSuccess("Worker profile saved.");
    } catch (error) {
      if (error instanceof ApiClientError) {
        setSaveError(error.message);
      } else {
        setSaveError("Unable to save profile right now.");
      }
    } finally {
      setIsSaving(false);
    }
  }

  const publicPassportPath = `/passport/public/${profile.passportToken}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">
          WORKER PROFILE &amp; COMCARD
        </p>
        <h1 className="mt-1.5 break-words font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
          {profile.fullName}
        </h1>
        <p className="mt-1.5 text-sm text-[#6b7280] sm:text-base">
          Upload your ComCard for ILMU AI extraction or edit your verified
          worker profile manually.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <AvatarUpload
            name={profile.fullName}
            initialAvatarUrl={profile.avatarUrl}
            onUploaded={(avatarUrl) =>
              setProfile((prev) => ({ ...prev, avatarUrl }))
            }
          />
          <ComCardUpload
            comCardSignedUrl={profile.comCardSignedUrl}
            onExtracted={(result, signedUrl) => {
              setFallbackNotice(null);
              setExtraction(result);
              if (signedUrl !== undefined) {
                setProfile((prev) => ({
                  ...prev,
                  comCardSignedUrl: signedUrl,
                }));
              }
            }}
            onFallbackToManual={(reason) => {
              setExtraction(null);
              setFallbackNotice(reason);
            }}
            onUploadedOnly={(signedUrl) => {
              setProfile((prev) => ({
                ...prev,
                comCardSignedUrl: signedUrl,
              }));
              setSaveSuccess("ComCard file uploaded to private storage.");
            }}
          />

          {fallbackNotice && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-[#fde68a] bg-[#fef3c7] px-4 py-3 text-sm text-[#b45309]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{fallbackNotice}</span>
            </div>
          )}

          {extraction && (
            <ComCardReviewForm
              extraction={extraction}
              currentProfile={profile}
              onConfirmed={(updated) => {
                syncFormFromProfile(updated);
                setExtraction(null);
                setSaveSuccess(
                  "ComCard details confirmed and saved to your profile."
                );
              }}
              onDiscard={() => setExtraction(null)}
            />
          )}

          <section className="rounded-[20px] border border-[#e5e7eb] bg-white p-5 sm:p-6">
            <div className="mb-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">
                PROFILE DETAILS
              </p>
              <h2 className="mt-1 font-heading text-lg font-semibold text-[#09090b]">
                Manual Profile Editor
              </h2>
            </div>

            {saveError && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-[#fecaca] bg-[#fee2e2] px-4 py-3 text-sm text-[#b91c1c]"
              >
                {saveError}
              </div>
            )}

            {saveSuccess && (
              <div
                role="status"
                className="mb-4 flex items-center gap-2 rounded-xl border border-[#bbf7d0] bg-[#dcfce7] px-4 py-3 text-sm text-[#15803d]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{saveSuccess}</span>
              </div>
            )}

            <form onSubmit={handleManualSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-fullname"
                    className="mb-1.5 block text-sm font-medium text-[#111827]"
                  >
                    Full name
                  </label>
                  <Input
                    id="profile-fullname"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    minLength={2}
                    className="h-11 rounded-xl border-[#e5e7eb] text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-phone"
                    className="mb-1.5 block text-sm font-medium text-[#111827]"
                  >
                    WhatsApp / Phone (private)
                  </label>
                  <Input
                    id="profile-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g., 60123456789"
                    className="h-11 rounded-xl border-[#e5e7eb] text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-headline"
                  className="mb-1.5 block text-sm font-medium text-[#111827]"
                >
                  Headline
                </label>
                <Input
                  id="profile-headline"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g., Bilingual Event Crew & Brand Ambassador"
                  className="h-11 rounded-xl border-[#e5e7eb] text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-bio"
                  className="mb-1.5 block text-sm font-medium text-[#111827]"
                >
                  Bio &amp; Past Experience
                </label>
                <Textarea
                  id="profile-bio"
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share your event experience, strengths, and availability."
                  className="rounded-xl border-[#e5e7eb] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-languages"
                    className="mb-1.5 block text-sm font-medium text-[#111827]"
                  >
                    Languages (comma-separated)
                  </label>
                  <Input
                    id="profile-languages"
                    value={languagesText}
                    onChange={(e) => setLanguagesText(e.target.value)}
                    placeholder="English, Bahasa Melayu, Mandarin"
                    className="h-11 rounded-xl border-[#e5e7eb] text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-skills"
                    className="mb-1.5 block text-sm font-medium text-[#111827]"
                  >
                    Skills (comma-separated)
                  </label>
                  <Input
                    id="profile-skills"
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    placeholder="Event Registration, Ushering, Promoter"
                    className="h-11 rounded-xl border-[#e5e7eb] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-height"
                    className="mb-1.5 block text-sm font-medium text-[#111827]"
                  >
                    Height (cm, optional)
                  </label>
                  <Input
                    id="profile-height"
                    type="number"
                    min={100}
                    max={250}
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    placeholder="Optional"
                    className="h-11 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-weight"
                    className="mb-1.5 block text-sm font-medium text-[#111827]"
                  >
                    Weight (kg, optional)
                  </label>
                  <Input
                    id="profile-weight"
                    type="number"
                    min={30}
                    max={250}
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    placeholder="Optional"
                    className="h-11 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#e5e7eb] bg-[#fafafa] px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-[#111827]">
                    Public Work Passport Visibility
                  </p>
                  <p className="text-xs text-[#6b7280]">
                    Controls whether employers can view your public reputation
                    link. Never exposes phone, email, or GPS.
                  </p>
                </div>
                <Switch
                  checked={isPassportPublic}
                  onCheckedChange={setIsPassportPublic}
                  aria-label="Toggle public work passport visibility"
                />
              </div>

              <Button
                type="submit"
                disabled={isSaving}
                className="h-11 w-full rounded-full bg-[#09090b] px-6 text-sm font-semibold text-white hover:bg-[#18181b] sm:w-auto"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Profile
                  </>
                )}
              </Button>
            </form>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="sticky top-6 rounded-[20px] border border-[#e5e7eb] bg-white p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">
              WORK PASSPORT
            </p>
            <h3 className="mt-1.5 font-heading text-lg font-semibold text-[#09090b]">
              Shareable Reputation
            </h3>
            <p className="mt-1 text-sm text-[#6b7280]">
              Your verified shifts, hours, and employer endorsements are
              aggregated automatically.
            </p>

            <div className="mt-4 flex items-center gap-2">
              {isPassportPublic ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dcfce7] px-2.5 py-0.5 text-xs font-medium text-[#15803d]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
                  Public Passport Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-medium text-[#b45309]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#d97706]" />
                  Private (Returns 404)
                </span>
              )}
            </div>

            <div className="mt-4 rounded-lg border border-[#e5e7eb] bg-[#f3f4f6] px-3 py-2 font-mono text-xs text-[#374151] break-all">
              {publicPassportPath}
            </div>

            <Link
              href={publicPassportPath}
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#e5e7eb] bg-white px-5 text-sm font-semibold text-[#111827] hover:bg-[#f3f4f6]"
            >
              Preview Public Passport
              <ExternalLink className="h-4 w-4" />
            </Link>

            <div className="mt-5 flex items-start gap-2 border-t border-[#f0f1f4] pt-4 text-xs text-[#6b7280]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1d4ed8]" />
              <span>
                Email, phone, and attendance photos are never exposed on your
                Public Work Passport.
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
