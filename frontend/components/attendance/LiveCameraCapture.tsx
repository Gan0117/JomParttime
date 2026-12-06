"use client";

import { startTransition, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { useCamera } from "@/frontend/hooks/useCamera";
import { useGeolocation } from "@/frontend/hooks/useGeolocation";
import { ApiClientError, apiClient } from "@/frontend/lib/api-client";
import type { AttendanceEventTypeValue } from "@/shared/lib/attendance-math";

interface LiveCameraCaptureProps {
  applicationId: string;
  eventType: AttendanceEventTypeValue;
  venue: string;
}

export function LiveCameraCapture({
  applicationId,
  eventType,
  venue,
}: LiveCameraCaptureProps) {
  const router = useRouter();
  const {
    videoRef,
    status: cameraStatus,
    errorMessage: cameraError,
    startCamera,
    stopCamera,
    captureFrame,
  } = useCamera();
  const geo = useGeolocation();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  async function handleCaptureAndSubmit() {
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const blob = await captureFrame();
      const formData = new FormData();
      formData.append(
        "photo",
        new File([blob], `${eventType.toLowerCase()}.jpg`, {
          type: "image/jpeg",
        })
      );
      if (geo.latitude !== null && geo.longitude !== null) {
        formData.append("latitude", String(geo.latitude));
        formData.append("longitude", String(geo.longitude));
      }

      const endpoint =
        eventType === "CHECK_IN"
          ? `/api/attendance/${applicationId}/check-in`
          : `/api/attendance/${applicationId}/check-out`;

      await apiClient(endpoint, {
        method: "POST",
        body: formData,
      });

      stopCamera();
      startTransition(() => router.refresh());
    } catch (error) {
      if (error instanceof ApiClientError) {
        setSubmitError(error.message);
      } else if (error instanceof Error) {
        setSubmitError(error.message);
      } else {
        setSubmitError("Unable to submit attendance photo. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const eventLabel = eventType === "CHECK_IN" ? "CHECK-IN" : "CHECK-OUT";

  return (
    <section className="overflow-hidden rounded-[20px] bg-[#09090b] text-white">
      {/* Top HUD Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272a] px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#1d4ed8] px-3 py-1 text-xs font-semibold text-white">
            <Camera className="h-3.5 w-3.5" />
            {eventLabel}
          </span>
          <span className="truncate text-xs text-[#d4d4d8]" title={venue}>{venue}</span>
        </div>

        <span
          className={
            geo.status === "ready"
              ? "inline-flex items-center gap-1.5 rounded-full bg-[#dcfce7]/15 px-2.5 py-1 text-xs font-medium text-[#4ade80]"
              : "inline-flex items-center gap-1.5 rounded-full bg-[#27272a] px-2.5 py-1 text-xs font-medium text-[#d4d4d8]"
          }
        >
          <MapPin className="h-3.5 w-3.5" />
          {geo.status === "ready"
            ? "GPS Ready (Device-Reported)"
            : geo.status === "requesting"
              ? "Checking GPS..."
              : "GPS Unavailable"}
        </span>
      </div>

      {/* Live Video Viewport (No File Picker / Gallery Fallback) */}
      <div className="relative aspect-[4/3] w-full bg-[#18181b] sm:aspect-video">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full object-cover"
        />

        {(cameraStatus === "denied" || cameraStatus === "unavailable") && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#09090b]/90 p-6 text-center">
            <ShieldAlert className="h-10 w-10 text-[#f59e0b]" />
            <p className="mt-3 max-w-sm text-sm font-medium text-[#f9fafb]">
              {cameraError ??
                "Live camera access is required for attendance verification."}
            </p>
            <p className="mt-1 text-xs text-[#d4d4d8]">
              Gallery uploads are disabled to protect evidence integrity.
            </p>
            <Button
              type="button"
              onClick={startCamera}
              className="mt-4 h-11 rounded-full bg-white px-5 text-sm font-semibold text-[#09090b] hover:bg-[#f3f4f6]"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry Camera
            </Button>
          </div>
        )}

        {cameraStatus === "requesting" && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#09090b]/70">
            <Loader2 className="h-7 w-7 animate-spin text-white" />
          </div>
        )}
      </div>

      {submitError && (
        <div
          role="alert"
          className="mx-4 mt-4 rounded-xl border border-[#fecaca]/30 bg-[#dc2626]/20 px-4 py-3 text-xs text-[#fecaca]"
        >
          {submitError}
        </div>
      )}

      {/* Bottom Shutter Bar */}
      <div className="flex flex-col items-center justify-center gap-2 px-4 py-5">
        <button
          type="button"
          onClick={handleCaptureAndSubmit}
          disabled={cameraStatus !== "active" || isSubmitting}
          aria-label={`Capture live ${eventLabel} photo`}
          className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#09090b] ring-4 ring-white/30 transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSubmitting ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <span className="h-12 w-12 rounded-full border-2 border-[#09090b]" />
          )}
        </button>
        <p className="text-xs text-[#d4d4d8]">
          {isSubmitting
            ? "Hashing & burning server watermark..."
            : `Tap shutter to capture live ${eventLabel} evidence`}
        </p>
      </div>
    </section>
  );
}
