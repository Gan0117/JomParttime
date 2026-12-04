import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applicationLifecycle,
  bucketByDay,
  bucketByMonth,
  mytDayKey,
  positionInRange,
  ratingDistribution,
  startOfMytDay,
} from "../shared/lib/viz-math";

describe("MYT day keys", () => {
  it("rolls to the next day at 16:00 UTC (midnight MYT)", () => {
    assert.equal(mytDayKey(new Date("2026-03-10T15:59:00Z")), "2026-03-10");
    assert.equal(mytDayKey(new Date("2026-03-10T16:00:00Z")), "2026-03-11");
    assert.equal(startOfMytDay(new Date("2026-03-10T20:00:00Z")).toISOString(), "2026-03-10T16:00:00.000Z");
  });
});

describe("bucketByMonth", () => {
  it("returns the last N months oldest first, summing values in MYT", () => {
    const now = new Date("2026-03-15T04:00:00Z");
    const buckets = bucketByMonth(
      [
        { date: new Date("2026-03-01T02:00:00Z"), value: 4 },
        { date: new Date("2026-03-03T02:00:00Z"), value: 3.5 },
        // 31 Jan 17:00 UTC is already 1 Feb in MYT
        { date: new Date("2026-01-31T17:00:00Z"), value: 6 },
        { date: new Date("2025-01-01T02:00:00Z"), value: 99 },
      ],
      now,
      3
    );
    assert.deepEqual(
      buckets.map((b) => [b.key, b.label, b.value, b.count]),
      [
        ["2026-01", "Jan", 0, 0],
        ["2026-02", "Feb", 6, 1],
        ["2026-03", "Mar", 7.5, 2],
      ]
    );
  });

  it("crosses year boundaries", () => {
    const keys = bucketByMonth([], new Date("2026-01-10T00:00:00Z"), 3).map((b) => b.key);
    assert.deepEqual(keys, ["2025-11", "2025-12", "2026-01"]);
  });
});

describe("bucketByDay", () => {
  it("counts dates per MYT day for the window ending today", () => {
    const now = new Date("2026-03-10T04:00:00Z");
    const buckets = bucketByDay(
      [new Date("2026-03-10T01:00:00Z"), new Date("2026-03-09T17:00:00Z"), new Date("2026-03-08T03:00:00Z"), new Date("2026-02-01T00:00:00Z")],
      now,
      3
    );
    assert.deepEqual(buckets, [
      { key: "2026-03-08", value: 1 },
      { key: "2026-03-09", value: 0 },
      { key: "2026-03-10", value: 2 },
    ]);
  });
});

describe("ratingDistribution", () => {
  it("orders 5 to 1 stars and ignores out-of-range values", () => {
    assert.deepEqual(ratingDistribution([5, 5, 4, 1, 7]), [
      { stars: 5, count: 2 },
      { stars: 4, count: 1 },
      { stars: 3, count: 0 },
      { stars: 2, count: 0 },
      { stars: 1, count: 1 },
    ]);
  });
});

describe("positionInRange", () => {
  it("clamps to 0..1 and guards an empty range", () => {
    assert.equal(positionInRange(5, 0, 10), 0.5);
    assert.equal(positionInRange(-1, 0, 10), 0);
    assert.equal(positionInRange(20, 0, 10), 1);
    assert.equal(positionInRange(5, 10, 10), 0);
  });
});

describe("applicationLifecycle", () => {
  it("maps application + attendance status to a journey step", () => {
    assert.deepEqual(applicationLifecycle("PENDING", null), { current: 0, ended: null });
    assert.deepEqual(applicationLifecycle("ACCEPTED", null), { current: 1, ended: null });
    assert.deepEqual(applicationLifecycle("ACCEPTED", "NOT_STARTED"), { current: 1, ended: null });
    assert.deepEqual(applicationLifecycle("ACCEPTED", "CHECKED_IN"), { current: 2, ended: null });
    assert.deepEqual(applicationLifecycle("ACCEPTED", "CHECKED_OUT"), { current: 3, ended: null });
    assert.deepEqual(applicationLifecycle("ACCEPTED", "VERIFIED"), { current: 4, ended: null });
    assert.deepEqual(applicationLifecycle("ACCEPTED", "FLAGGED_FOR_REVIEW"), { current: 3, ended: "Flagged" });
    assert.deepEqual(applicationLifecycle("REJECTED", null), { current: 0, ended: "Not selected" });
    assert.deepEqual(applicationLifecycle("WITHDRAWN", null), { current: 0, ended: "Withdrawn" });
  });
});
