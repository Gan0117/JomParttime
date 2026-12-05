"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  ExternalLink,
  FileText,
  Loader2,
  Sparkles,
  Upload,
} from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { Textarea } from "@/frontend/components/ui/textarea";
import { ApiClientError, apiClient } from "@/frontend/lib/api-client";
import type { ComCardExtractionResult } from "@/shared/validations/profile";

interface ComCardUploadProps {
  comCardSignedUrl: string | null;
  onExtracted: (
    extraction: ComCardExtractionResult,
    uploadedSignedUrl?: string | null
  ) => void;
  onFallbackToManual: (reason: string) => void;
  onUploadedOnly: (signedUrl: string | null) => void;
}

export function ComCardUpload({
  comCardSignedUrl,
  onExtracted,
  onFallbackToManual,
  onUploadedOnly,
}: ComCardUploadProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [textContent, setTextContent] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [isUploadingOnly, setIsUploadingOnly] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleParseWithAi() {
    setErrorMessage(null);

    if (!selectedFile && !textContent.trim()) {
      setErrorMessage(
        "Please upload a ComCard file (PDF/JPG/PNG/WebP) or paste your ComCard/resume text."
      );
      return;
    }

    setIsParsing(true);
    try {
      const formData = new FormData();
      if (selectedFile) {
        formData.append("file", selectedFile);
      }
      if (textContent.trim()) {
        formData.append("textContent", textContent.trim());
      }

      const result = await apiClient<{
        extraction: ComCardExtractionResult;
        uploadedComCard: {
          storagePath: string;
          signedUrl: string | null;
        } | null;
      }>("/api/ai/comcard", {
        method: "POST",
        body: formData,
      });

      onExtracted(
        result.extraction,
        result.uploadedComCard?.signedUrl ?? undefined
      );
    } catch (error) {
      if (error instanceof ApiClientError && error.code === "AI_UNAVAILABLE") {
        onFallbackToManual(error.message);
      } else if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        onFallbackToManual(
          "Unable to reach ILMU AI right now. You can enter your details manually below."
        );
      }
    } finally {
      setIsParsing(false);
    }
  }

  async function handleUploadOnly() {
    setErrorMessage(null);
    if (!selectedFile) {
      setErrorMessage("Please select a ComCard file first.");
      return;
    }

    setIsUploadingOnly(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const result = await apiClient<{
        storagePath: string;
        signedUrl: string | null;
      }>("/api/profile/worker/comcard", {
        method: "POST",
        body: formData,
      });

      onUploadedOnly(result.signedUrl);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to upload ComCard right now.");
      }
    } finally {
      setIsUploadingOnly(false);
    }
  }

  return (
    <section className="rounded-[20px] border border-[#e5e7eb] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef2ff] px-2.5 py-0.5 text-xs font-medium text-[#4338ca]">
            <Sparkles className="h-3.5 w-3.5" />
            ILMU AI ComCard Parser
          </span>
          <h2 className="mt-2 font-heading text-lg font-semibold tracking-[-0.015em] text-[#09090b]">
            Upload your ComCard or paste bio text
          </h2>
          <p className="mt-1 text-sm text-[#6b7280]">
            A ComCard is your personal talent card (skills, languages, past
            events). ILMU AI extracts a preview for you to review — nothing is
            saved until you confirm.
          </p>
        </div>

        {comCardSignedUrl && (
          <a
            href={comCardSignedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#e5e7eb] bg-white px-4 text-xs font-medium text-[#111827] hover:border-[#d1d5db]"
          >
            <FileText className="h-3.5 w-3.5 text-[#1d4ed8]" />
            View Current ComCard
            <ExternalLink className="h-3 w-3 text-[#6b7280]" />
          </a>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#fecaca] bg-[#fee2e2] px-4 py-3 text-sm text-[#b91c1c]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="mt-4 space-y-4">
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              setSelectedFile(file);
              setErrorMessage(null);
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[88px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#d1d5db] bg-[#fafafa] px-4 py-5 text-center transition-colors hover:border-[#6d6ce8] hover:bg-[#eef2ff]/40"
          >
            <Upload className="h-5 w-5 text-[#6d6ce8]" />
            <span className="mt-2 text-sm font-medium text-[#111827]">
              {selectedFile
                ? selectedFile.name
                : "Tap to upload ComCard (PDF, JPG, PNG, WebP · max 10MB)"}
            </span>
            <span className="mt-0.5 text-xs text-[#6b7280]">
              Stored privately; only shared via signed URLs
            </span>
          </button>
        </div>

        <div>
          <label
            htmlFor="comcard-text"
            className="mb-1.5 block text-sm font-medium text-[#111827]"
          >
            Or paste ComCard / resume text (EN, BM, Manglish, ZH)
          </label>
          <Textarea
            id="comcard-text"
            rows={4}
            placeholder="e.g., Name: Aisyah, 165cm, fluent in BM/EN/Mandarin. Experienced event crew at Mid Valley & KLCC roadshows, registration & VIP ushering."
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            className="rounded-xl border-[#e5e7eb] bg-white text-sm text-[#111827] placeholder:text-[#9ca3af]"
          />
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <Button
            type="button"
            onClick={handleParseWithAi}
            disabled={isParsing || isUploadingOnly}
            className="h-11 rounded-full bg-[#6d6ce8] px-5 text-sm font-semibold text-white hover:bg-[#5b5ad6]"
          >
            {isParsing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Parsing with ILMU AI...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Parse ComCard with ILMU AI
              </>
            )}
          </Button>

          {selectedFile && (
            <Button
              type="button"
              variant="outline"
              onClick={handleUploadOnly}
              disabled={isParsing || isUploadingOnly}
              className="h-11 rounded-full border-[#e5e7eb] bg-white px-5 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
            >
              {isUploadingOnly ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                "Save File Only"
              )}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
