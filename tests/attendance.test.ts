import assert from "node:assert/strict";
import crypto from "node:crypto";
import { describe, it } from "node:test";
import sharp from "sharp";
import {
  calculateVerifiedHours,
  canTransitionAttendance,
} from "@/shared/lib/attendance-math";

describe("Attendance Hours & State Transitions", () => {
  it("calculates normal 8-hour shift accurately", () => {
    const checkIn = new Date("2026-12-12T10:00:00+08:00");
    const checkOut = new Date("2026-12-12T18:00:00+08:00");
    assert.equal(calculateVerifiedHours(checkIn, checkOut), 8);
  });

  it("calculates fractional hours and deducts explicit unpaid break", () => {
    const checkIn = new Date("2026-12-12T09:00:00+08:00");
    const checkOut = new Date("2026-12-12T17:45:00+08:00"); // 8.75h
    assert.equal(calculateVerifiedHours(checkIn, checkOut), 8.75);
    assert.equal(calculateVerifiedHours(checkIn, checkOut, 45), 8);
  });

  it("clamps negative durations to 0", () => {
    const checkIn = new Date("2026-12-12T18:00:00+08:00");
    const checkOut = new Date("2026-12-12T17:00:00+08:00");
    assert.equal(calculateVerifiedHours(checkIn, checkOut), 0);
  });

  it("enforces valid attendance state transitions", () => {
    assert.equal(canTransitionAttendance("NOT_STARTED", "CHECK_IN"), true);
    assert.equal(canTransitionAttendance(null, "CHECK_IN"), true);
    assert.equal(canTransitionAttendance("NOT_STARTED", "CHECK_OUT"), false);
    assert.equal(canTransitionAttendance("CHECKED_IN", "CHECK_IN"), false);
    assert.equal(canTransitionAttendance("CHECKED_IN", "CHECK_OUT"), true);
    assert.equal(canTransitionAttendance("CHECKED_OUT", "CHECK_OUT"), false);
    assert.equal(canTransitionAttendance("VERIFIED", "CHECK_OUT"), false);
  });

  it("generates deterministic SHA-256 hash and sharp + SVG watermarked JPEG", async () => {
    const rawJpeg = await sharp({
      create: {
        width: 640,
        height: 480,
        channels: 3,
        background: { r: 29, g: 78, b: 216 },
      },
    })
      .jpeg()
      .toBuffer();

    const hashA = crypto.createHash("sha256").update(rawJpeg).digest("hex");
    const hashB = crypto.createHash("sha256").update(rawJpeg).digest("hex");
    assert.equal(hashA, hashB);
    assert.equal(hashA.length, 64);

    const svgOverlay = `<svg width="640" height="150" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="640" height="150" fill="rgba(9, 9, 11, 0.78)" />
      <text x="24" y="28" fill="#6D6CE8" font-family="sans-serif" font-size="16" font-weight="bold">JOMPARTTIME ATTENDANCE EVIDENCE</text>
      <text x="24" y="60" fill="#F9FAFB" font-family="sans-serif" font-size="15">Worker: Daniel Tan | Event: CHECK-IN</text>
    </svg>`;

    const watermarked = await sharp(rawJpeg)
      .composite([{ input: Buffer.from(svgOverlay), gravity: "south" }])
      .jpeg({ quality: 88 })
      .toBuffer();

    const meta = await sharp(watermarked).metadata();
    assert.equal(meta.format, "jpeg");
    assert.equal(meta.width, 640);
    assert.equal(meta.height, 480);
    assert.ok(watermarked.length > 0);
  });
});
