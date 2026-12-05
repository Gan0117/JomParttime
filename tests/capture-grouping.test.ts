import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  annotateCaptureGroupConflicts,
  groupCapturesForDisplay,
} from "@/shared/lib/capture-grouping";
import type { JobCaptureDto } from "@/shared/validations/capture";

function makeCapture(
  overrides: Partial<JobCaptureDto> & { id: string }
): JobCaptureDto {
  return {
    workerId: "w-1",
    source: "TELEGRAM",
    originalText: "14-20 Dec 10am-10pm RM900 in total",
    sourceImageUrl: null,
    extractedData: {},
    commitmentStatus: "PENDING_CONFIRMATION",
    matchedApplicationId: null,
    jobTitle: "Event Crew",
    companyName: null,
    venue: "Mid Valley",
    startAt: "2026-12-14T02:00:00.000Z",
    endAt: "2026-12-14T14:00:00.000Z",
    hourlyRate: null,
    dressCode: null,
    reportingInstructions: null,
    createdAt: "2026-12-04T14:00:00.000Z",
    updatedAt: "2026-12-04T14:00:00.000Z",
    ...overrides,
  };
}

describe("Capture Grouping for /bot UI", () => {
  it("groups captures with shared batchId and sorts chronologically", () => {
    const items = [
      makeCapture({
        id: "c-3",
        startAt: "2026-12-16T02:00:00.000Z",
        endAt: "2026-12-16T14:00:00.000Z",
        extractedData: { batchId: "batch-abc" },
      }),
      makeCapture({
        id: "c-1",
        startAt: "2026-12-14T02:00:00.000Z",
        endAt: "2026-12-14T14:00:00.000Z",
        extractedData: { batchId: "batch-abc" },
      }),
      makeCapture({
        id: "c-2",
        startAt: "2026-12-15T02:00:00.000Z",
        endAt: "2026-12-15T14:00:00.000Z",
        extractedData: { batchId: "batch-abc" },
      }),
    ];

    const groups = groupCapturesForDisplay(items);
    assert.equal(groups.length, 1);
    assert.equal(groups[0].isMultiDay, true);
    assert.equal(groups[0].dayCount, 3);
    assert.deepEqual(groups[0].ids, ["c-1", "c-2", "c-3"]);
    assert.ok(groups[0].dateRangeLabel?.includes("14 Dec"));
    assert.ok(groups[0].dateRangeLabel?.includes("16 Dec 2026"));
  });

  it("groups legacy rows without batchId sharing originalText, source, status within 15s", () => {
    const items = [
      makeCapture({
        id: "l-1",
        startAt: "2026-12-11T02:00:00.000Z",
        endAt: "2026-12-11T14:00:00.000Z",
        createdAt: "2026-12-04T14:00:00.000Z",
      }),
      makeCapture({
        id: "l-2",
        startAt: "2026-12-12T02:00:00.000Z",
        endAt: "2026-12-12T14:00:00.000Z",
        createdAt: "2026-12-04T14:00:04.000Z",
      }),
    ];

    const groups = groupCapturesForDisplay(items);
    assert.equal(groups.length, 1);
    assert.equal(groups[0].dayCount, 2);
  });

  it("keeps distinct single-day captures separate", () => {
    const items = [
      makeCapture({
        id: "s-1",
        originalText: "esok 10am-6pm KLCC",
        createdAt: "2026-12-04T14:00:00.000Z",
      }),
      makeCapture({
        id: "s-2",
        originalText: "Sunway expo usher",
        createdAt: "2026-12-04T14:00:02.000Z",
      }),
    ];

    const groups = groupCapturesForDisplay(items);
    assert.equal(groups.length, 2);
    assert.equal(groups[0].isMultiDay, false);
    assert.equal(groups[1].isMultiDay, false);
  });

  it("preserves capturedDate fallback instead of Date missing when startAt is null", () => {
    const groups = groupCapturesForDisplay([
      makeCapture({
        id: "cap-date-only",
        startAt: null,
        endAt: null,
        extractedData: { capturedDate: "2026-12-12" },
      }),
    ]);

    assert.equal(groups.length, 1);
    assert.ok(groups[0].dateRangeLabel?.includes("12 Dec 2026"));
    assert.ok(groups[0].dateRangeLabel?.includes("Time needed"));
  });

  it("annotates CONFIRMED_FCFS and PENDING_CHOICE overlap notices accurately", () => {
    const groups = groupCapturesForDisplay([
      makeCapture({
        id: "confirmed-1",
        jobTitle: "KLCC Promoter",
        commitmentStatus: "CONFIRMED",
        startAt: "2026-12-14T02:00:00.000Z",
        endAt: "2026-12-14T10:00:00.000Z",
        originalText: "KLCC",
      }),
      makeCapture({
        id: "pending-vs-confirmed",
        jobTitle: "Mid Valley Crew",
        commitmentStatus: "PENDING_CONFIRMATION",
        startAt: "2026-12-14T05:00:00.000Z",
        endAt: "2026-12-14T12:00:00.000Z",
        originalText: "Mid Valley",
      }),
      makeCapture({
        id: "pending-a",
        jobTitle: "TRX Usher",
        commitmentStatus: "PENDING_CONFIRMATION",
        startAt: "2026-12-18T02:00:00.000Z",
        endAt: "2026-12-18T10:00:00.000Z",
        originalText: "TRX",
      }),
      makeCapture({
        id: "pending-b",
        jobTitle: "Pavilion Crew",
        commitmentStatus: "PENDING_CONFIRMATION",
        startAt: "2026-12-18T06:00:00.000Z",
        endAt: "2026-12-18T12:00:00.000Z",
        originalText: "Pavilion",
      }),
    ]);

    const notices = annotateCaptureGroupConflicts(groups);
    const fcfs = notices.get("single:pending-vs-confirmed");
    assert.equal(fcfs?.kind, "CONFIRMED_FCFS");
    assert.ok(fcfs?.message.includes("KLCC Promoter"));

    const choiceA = notices.get("single:pending-a");
    const choiceB = notices.get("single:pending-b");
    assert.equal(choiceA?.kind, "PENDING_CHOICE");
    assert.ok(choiceA?.message.includes("Pavilion Crew"));
    assert.equal(choiceB?.kind, "PENDING_CHOICE");
    assert.ok(choiceB?.message.includes("TRX Usher"));
  });
});
