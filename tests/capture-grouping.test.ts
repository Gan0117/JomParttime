import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { groupCapturesForDisplay } from "@/shared/lib/capture-grouping";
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
});
