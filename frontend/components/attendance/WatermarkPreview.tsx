import { Clock, MapPin, ShieldCheck } from "lucide-react";

interface WatermarkPreviewProps {
  eventLabel: "CHECK-IN" | "CHECK-OUT";
  imageUrl: string | null;
  serverTimestampIso: string | null;
  venue: string | null;
  latitude: number | null;
  longitude: number | null;
  imageHash: string | null;
}

export function WatermarkPreview({
  eventLabel,
  imageUrl,
  serverTimestampIso,
  venue,
  latitude,
  longitude,
  imageHash,
}: WatermarkPreviewProps) {
  if (!serverTimestampIso) {
    return null;
  }

  const formattedTime = new Date(serverTimestampIso).toLocaleString("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    dateStyle: "medium",
    timeStyle: "medium",
  });

  return (
    <div className="overflow-hidden rounded-[20px] border border-[#e5e7eb] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0f1f4] px-4 py-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803d]">
          <ShieldCheck className="h-4 w-4 text-[#22c55e]" />
          {eventLabel} EVIDENCE RECORDED
        </span>
        <span className="font-mono text-xs text-[#6b7280] tabular-nums">
          {formattedTime} MYT
        </span>
      </div>

      {imageUrl && (
        <div className="bg-[#09090b]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={`Watermarked ${eventLabel} evidence`}
            className="max-h-[360px] w-full object-contain"
          />
        </div>
      )}

      <div className="space-y-2 p-4 text-xs text-[#374151]">
        <p className="flex items-center gap-1.5 font-mono tabular-nums">
          <Clock className="h-3.5 w-3.5 text-[#1d4ed8]" />
          Server Time: {formattedTime} MYT
        </p>
        <p className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-[#6b7280]" />
          Venue: {venue ?? "Not specified"} · GPS (Device-Reported):{" "}
          {latitude !== null && longitude !== null
            ? `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
            : "Unavailable"}
        </p>
        {imageHash && (
          <p className="truncate font-mono text-[11px] text-[#6b7280]" title={imageHash}>
            SHA-256: {imageHash}
          </p>
        )}
      </div>
    </div>
  );
}
