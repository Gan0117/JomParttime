import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildIcsContent,
  hasBufferGapWarning,
  hasTimeOverlap,
} from "@/shared/lib/calendar-math";

describe("Calendar Conflict Engine (Half-Open Intervals)", () => {
  it("detects overlapping shifts (10:00-14:00 vs 13:00-18:00 MYT)", () => {
    const aStart = new Date("2026-12-12T10:00:00+08:00");
    const aEnd = new Date("2026-12-12T14:00:00+08:00");
    const bStart = new Date("2026-12-12T13:00:00+08:00");
    const bEnd = new Date("2026-12-12T18:00:00+08:00");

    assert.equal(hasTimeOverlap(aStart, aEnd, bStart, bEnd), true);
  });

  it("treats adjacent shifts (10:00-14:00 vs 14:00-18:00 MYT) as NO direct overlap", () => {
    const aStart = new Date("2026-12-12T10:00:00+08:00");
    const aEnd = new Date("2026-12-12T14:00:00+08:00");
    const bStart = new Date("2026-12-12T14:00:00+08:00");
    const bEnd = new Date("2026-12-12T18:00:00+08:00");

    assert.equal(hasTimeOverlap(aStart, aEnd, bStart, bEnd), false);
  });

  it("detects contained shift (10:00-18:00 vs 12:00-14:00 MYT)", () => {
    const aStart = new Date("2026-12-12T10:00:00+08:00");
    const aEnd = new Date("2026-12-12T18:00:00+08:00");
    const bStart = new Date("2026-12-12T12:00:00+08:00");
    const bEnd = new Date("2026-12-12T14:00:00+08:00");

    assert.equal(hasTimeOverlap(aStart, aEnd, bStart, bEnd), true);
  });

  it("flags buffer warning when non-overlapping gap is < 60 minutes", () => {
    const aStart = new Date("2026-12-12T10:00:00+08:00");
    const aEnd = new Date("2026-12-12T14:00:00+08:00");
    const bStart = new Date("2026-12-12T14:30:00+08:00");
    const bEnd = new Date("2026-12-12T18:00:00+08:00");

    assert.equal(hasTimeOverlap(aStart, aEnd, bStart, bEnd), false);
    assert.equal(hasBufferGapWarning(aStart, aEnd, bStart, bEnd, 60), true);
  });

  it("does not flag buffer warning when gap is >= 60 minutes", () => {
    const aStart = new Date("2026-12-12T10:00:00+08:00");
    const aEnd = new Date("2026-12-12T14:00:00+08:00");
    const bStart = new Date("2026-12-12T15:00:00+08:00");
    const bEnd = new Date("2026-12-12T19:00:00+08:00");

    assert.equal(hasTimeOverlap(aStart, aEnd, bStart, bEnd), false);
    assert.equal(hasBufferGapWarning(aStart, aEnd, bStart, bEnd, 60), false);
  });

  it("builds valid RFC 5545 .ics content for confirmed shifts only", () => {
    const ics = buildIcsContent([
      {
        id: "app-1",
        source: "MARKETPLACE",
        title: "Mid Valley Event Crew",
        companyName: "KL Events Sdn Bhd",
        venue: "Mid Valley Exhibition Centre, Kuala Lumpur",
        startAt: "2026-12-12T09:00:00+08:00",
        endAt: "2026-12-12T18:00:00+08:00",
        hourlyRate: 15,
        dressCode: "Black tee",
        instructions: "Report at Hall 1",
        status: "CONFIRMED",
      },
      {
        id: "cap-pending",
        source: "EXTERNAL_CHAT",
        title: "Unconfirmed Offer",
        companyName: null,
        venue: "Suria KLCC",
        startAt: "2026-12-13T10:00:00+08:00",
        endAt: "2026-12-13T18:00:00+08:00",
        hourlyRate: 13,
        dressCode: null,
        instructions: null,
        status: "PENDING_CONFIRMATION",
      },
    ]);

    assert.ok(ics.includes("BEGIN:VCALENDAR"));
    assert.ok(ics.includes("BEGIN:VEVENT"));
    assert.ok(ics.includes("SUMMARY:Mid Valley Event Crew"));
    assert.ok(ics.includes("LOCATION:Mid Valley Exhibition Centre\\, Kuala Lumpur"));
    assert.ok(!ics.includes("Unconfirmed Offer"));
    assert.ok(ics.includes("END:VCALENDAR"));
  });
});
