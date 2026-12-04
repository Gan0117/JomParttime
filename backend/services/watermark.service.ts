import "server-only";
import crypto from "node:crypto";
import sharp from "sharp";
import { MALAYSIA_TIMEZONE } from "@/shared/constants";
import type { AttendanceEventTypeValue } from "@/shared/lib/attendance-math";

export interface WatermarkMetadata {
  attendanceId: string;
  workerName: string;
  eventType: AttendanceEventTypeValue;
  serverTimestamp: Date;
  venueName: string;
  latitude?: number | null;
  longitude?: number | null;
}

export function computeSha256Hex(rawBuffer: Buffer): string {
  return crypto.createHash("sha256").update(rawBuffer).digest("hex");
}

export function formatMytTimestamp(date: Date): string {
  const formatted = new Intl.DateTimeFormat("en-MY", {
    timeZone: MALAYSIA_TIMEZONE,
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);

  return `${formatted} MYT`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Burns a tamper-evident semi-transparent dark footer bar onto a JPEG
 * presentation copy using sharp + inline SVG overlay (no node-canvas).
 */
export async function burnAttendanceWatermark(
  rawBuffer: Buffer,
  metadata: WatermarkMetadata
): Promise<Buffer> {
  const image = sharp(rawBuffer).rotate();
  const imgMeta = await image.metadata();
  const width = Math.max(imgMeta.width ?? 1080, 640);
  const height = Math.max(imgMeta.height ?? 720, 480);

  const barHeight = Math.max(150, Math.round(height * 0.24));
  const fontSize = Math.max(15, Math.round(width * 0.02));
  const titleSize = Math.max(16, Math.round(width * 0.022));
  const padX = 24;
  const lineGap = Math.round(fontSize * 1.4);

  const eventLabel =
    metadata.eventType === "CHECK_IN" ? "CHECK-IN" : "CHECK-OUT";
  const gpsLabel =
    typeof metadata.latitude === "number" &&
    typeof metadata.longitude === "number"
      ? `${metadata.latitude.toFixed(5)}, ${metadata.longitude.toFixed(5)}`
      : "Unavailable";

  const lines = [
    `Worker: ${metadata.workerName}  |  Event: ${eventLabel}`,
    `Server Time: ${formatMytTimestamp(metadata.serverTimestamp)}`,
    `Location: ${metadata.venueName}`,
    `GPS (Device-Reported): ${gpsLabel}  |  Evidence ID: ${metadata.attendanceId}`,
  ];

  const textNodes = lines
    .map((line, index) => {
      const y = 34 + titleSize + index * lineGap;
      return `<text x="${padX}" y="${y}" fill="#F9FAFB" font-family="sans-serif" font-size="${fontSize}">${escapeXml(line)}</text>`;
    })
    .join("");

  const svgOverlay = `<svg width="${width}" height="${barHeight}" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="${width}" height="${barHeight}" fill="rgba(9, 9, 11, 0.78)" />
    <text x="${padX}" y="28" fill="#6D6CE8" font-family="sans-serif" font-size="${titleSize}" font-weight="bold">JOMPARTTIME ATTENDANCE EVIDENCE</text>
    ${textNodes}
  </svg>`;

  const normalized = await image
    .resize({ width, height, fit: "fill" })
    .composite([
      {
        input: Buffer.from(svgOverlay),
        gravity: "south",
      },
    ])
    .jpeg({ quality: 88 })
    .toBuffer();

  return normalized;
}
