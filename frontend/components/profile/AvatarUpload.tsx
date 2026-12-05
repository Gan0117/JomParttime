"use client";

import { useRouter } from "next/navigation";
import { startTransition, useRef, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ApiClientError } from "@/frontend/lib/api-client";

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "JP"
  );
}

export function AvatarUpload({
  name,
  initialAvatarUrl,
  onUploaded,
}: {
  name: string;
  initialAvatarUrl: string | null;
  onUploaded?: (avatarUrl: string) => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [uploading, setUploading] = useState(false);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    const prevUrl = avatarUrl;
    setAvatarUrl(previewUrl);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/profile/avatar", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json().catch(() => null)) as
        | { success: true; data: { avatarUrl: string } }
        | { success: false; error?: { code?: string; message?: string } }
        | null;

      if (!response.ok || !payload || !payload.success) {
        const message =
          payload && !payload.success
            ? payload.error?.message ?? "Unable to upload photo."
            : "Unable to upload photo.";
        throw new ApiClientError(
          payload && !payload.success ? payload.error?.code ?? "UPLOAD_FAILED" : "UPLOAD_FAILED",
          message,
          response.status
        );
      }

      setAvatarUrl(payload.data.avatarUrl);
      onUploaded?.(payload.data.avatarUrl);
      toast.success("Profile photo updated.");
      startTransition(() => router.refresh());
    } catch (error) {
      setAvatarUrl(prevUrl);
      toast.error(
        error instanceof ApiClientError
          ? error.message
          : "Unable to upload profile photo."
      );
    } finally {
      URL.revokeObjectURL(previewUrl);
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#e5e7eb] bg-white p-4">
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- avatar may be an API proxy or Supabase URL
        <img
          src={avatarUrl}
          alt={name}
          className="h-16 w-16 shrink-0 rounded-full border border-[#e5e7eb] object-cover"
        />
      ) : (
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[#1d4ed8] font-heading text-lg font-bold text-white">
          {getInitials(name)}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[#111827]">Profile photo</p>
        <p className="text-xs text-[#6b7280]">
          Square JPEG, PNG, or WebP up to 5MB. Shown on your profile and Work Passport.
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />

      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#e5e7eb] bg-white px-4 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6] disabled:opacity-60"
      >
        {uploading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Camera className="h-4 w-4 text-[#6b7280]" />
        )}
        {uploading ? "Uploading..." : "Upload Photo"}
      </button>
    </div>
  );
}
