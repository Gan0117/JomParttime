"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Sparkles, X } from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { Input } from "@/frontend/components/ui/input";
import { Textarea } from "@/frontend/components/ui/textarea";
import { ApiClientError, apiClient } from "@/frontend/lib/api-client";
import type {
  ComCardExtractionResult,
  WorkerProfileDto,
} from "@/shared/validations/profile";

interface ComCardReviewFormProps {
  extraction: ComCardExtractionResult;
  currentProfile: WorkerProfileDto;
  onConfirmed: (updatedProfile: WorkerProfileDto) => void;
  onDiscard: () => void;
}

function parseCsvList(raw: string): string[] {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function ComCardReviewForm({
  extraction,
  currentProfile,
  onConfirmed,
  onDiscard,
}: ComCardReviewFormProps) {
  const [fullName, setFullName] = useState(
    extraction.fullName ?? currentProfile.fullName ?? ""
  );
  const [headline, setHeadline] = useState(extraction.headline ?? "");
  const [bio, setBio] = useState(extraction.introduction ?? "");
  const [languagesText, setLanguagesText] = useState(
    extraction.languages.join(", ")
  );
  const [skillsText, setSkillsText] = useState(extraction.skills.join(", "));
  const [heightCm, setHeightCm] = useState(
    extraction.heightCm !== null ? String(extraction.heightCm) : ""
  );
  const [weightKg, setWeightKg] = useState(
    extraction.weightKg !== null ? String(extraction.weightKg) : ""
  );
  const [confirmSensitive, setConfirmSensitive] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const hasSensitiveValues =
    heightCm.trim().length > 0 || weightKg.trim().length > 0;

  async function handleConfirmAndSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (hasSensitiveValues && !confirmSensitive) {
      setErrorMessage(
        "Please confirm the checkbox for saving optional height/weight details."
      );
      return;
    }

    const parsedHeight =
      heightCm.trim().length > 0 ? Number(heightCm.trim()) : null;
    const parsedWeight =
      weightKg.trim().length > 0 ? Number(weightKg.trim()) : null;

    if (
      parsedHeight !== null &&
      (Number.isNaN(parsedHeight) || parsedHeight < 100 || parsedHeight > 250)
    ) {
      setErrorMessage("Height must be between 100 and 250 cm.");
      return;
    }

    if (
      parsedWeight !== null &&
      (Number.isNaN(parsedWeight) || parsedWeight < 30 || parsedWeight > 250)
    ) {
      setErrorMessage("Weight must be between 30 and 250 kg.");
      return;
    }

    setIsSaving(true);
    try {
      const { profile } = await apiClient<{ profile: WorkerProfileDto }>(
        "/api/profile/worker",
        {
          method: "PUT",
          body: JSON.stringify({
            ...(fullName.trim().length >= 2
              ? { fullName: fullName.trim() }
              : {}),
            headline: headline.trim() || null,
            bio: bio.trim() || null,
            languages: parseCsvList(languagesText),
            skills: parseCsvList(skillsText),
            heightCm: parsedHeight,
            weightKg: parsedWeight,
          }),
        }
      );

      onConfirmed(profile);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to save extracted profile right now.");
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-[20px] border border-[#c7d2fe] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c7d2fe] bg-[#eef2ff] px-5 py-3.5 sm:px-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#4338ca]">
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>
            Extracted by ILMU AI — Review &amp; Confirm before saving
          </span>
        </div>
        <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-xs font-medium text-[#4338ca]">
          Confidence {Math.round(extraction.confidence * 100)}%
        </span>
      </div>

      <form onSubmit={handleConfirmAndSave} className="space-y-4 p-5 sm:p-6">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-[#fecaca] bg-[#fee2e2] px-4 py-3 text-sm text-[#b91c1c]"
          >
            {errorMessage}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="review-fullname"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Full name
            </label>
            <Input
              id="review-fullname"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Not detected — enter manually"
              className="h-11 rounded-xl border-[#e5e7eb] text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="review-headline"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Headline
            </label>
            <Input
              id="review-headline"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Not detected — enter manually"
              className="h-11 rounded-xl border-[#e5e7eb] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="review-languages"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Languages (comma-separated)
            </label>
            <Input
              id="review-languages"
              value={languagesText}
              onChange={(e) => setLanguagesText(e.target.value)}
              placeholder="Not detected — enter manually"
              className="h-11 rounded-xl border-[#e5e7eb] text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="review-skills"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Skills (comma-separated)
            </label>
            <Input
              id="review-skills"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Not detected — enter manually"
              className="h-11 rounded-xl border-[#e5e7eb] text-sm"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="review-bio"
            className="mb-1.5 block text-sm font-medium text-[#111827]"
          >
            Introduction / Bio
          </label>
          <Textarea
            id="review-bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Not detected — enter manually"
            className="rounded-xl border-[#e5e7eb] text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="review-height"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Height (cm, optional)
            </label>
            <Input
              id="review-height"
              type="number"
              min={100}
              max={250}
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              placeholder="Not detected — enter manually"
              className="h-11 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="review-weight"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Weight (kg, optional)
            </label>
            <Input
              id="review-weight"
              type="number"
              min={30}
              max={250}
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="Not detected — enter manually"
              className="h-11 rounded-xl border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>
        </div>

        {hasSensitiveValues && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#fde68a] bg-[#fef3c7] px-3.5 py-2.5 text-xs text-[#b45309]">
            <input
              type="checkbox"
              checked={confirmSensitive}
              onChange={(e) => setConfirmSensitive(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#d1d5db]"
            />
            <span>
              I confirm my optional height/weight details are accurate and may
              be saved to my worker profile.
            </span>
          </label>
        )}

        {extraction.experience.length > 0 && (
          <div className="rounded-xl border border-[#e5e7eb] bg-[#fafafa] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">
              DETECTED PAST EVENT EXPERIENCE
            </p>
            <ul className="mt-2 space-y-1.5 text-sm text-[#374151]">
              {extraction.experience.map((item, idx) => (
                <li key={idx} className="flex flex-wrap items-baseline gap-1.5">
                  <span className="font-medium text-[#111827]">
                    {item.role ?? "Role not specified"}
                  </span>
                  {item.eventName && <span>@ {item.eventName}</span>}
                  {item.year && (
                    <span className="font-mono text-xs text-[#6b7280]">
                      ({item.year})
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center">
          <Button
            type="submit"
            disabled={isSaving}
            className="h-11 rounded-full bg-[#09090b] px-6 text-sm font-semibold text-white hover:bg-[#18181b]"
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Confirm &amp; Save to Profile
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={onDiscard}
            disabled={isSaving}
            className="h-11 rounded-full border-[#e5e7eb] bg-white px-5 text-sm font-medium text-[#374151] hover:bg-[#f3f4f6]"
          >
            <X className="mr-1.5 h-4 w-4" />
            Discard Preview
          </Button>
        </div>
      </form>
    </section>
  );
}
