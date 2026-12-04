import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { expandExtractedJobDates } from "@/shared/lib/capture-dates";

describe("Multi-Day Shift Date Expander", () => {
  it("returns 1 date for a single-day shift", () => {
    assert.deepEqual(
      expandExtractedJobDates({ jobDate: "2026-12-11" }),
      ["2026-12-11"]
    );
  });

  it("expands an inclusive range (11-14 Dec -> 4 dates)", () => {
    assert.deepEqual(
      expandExtractedJobDates({
        jobDate: "2026-12-11",
        endDate: "2026-12-14",
      }),
      ["2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14"]
    );
  });

  it("expands cross-month / cross-year ranges accurately", () => {
    assert.deepEqual(
      expandExtractedJobDates({
        jobDate: "2026-12-30",
        endDate: "2027-01-02",
      }),
      ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]
    );
  });

  it("dedupes and sorts non-contiguous jobDates", () => {
    assert.deepEqual(
      expandExtractedJobDates({
        jobDate: "2026-12-11",
        jobDates: ["2026-12-14", "2026-12-11", "2026-12-11"],
      }),
      ["2026-12-11", "2026-12-14"]
    );
  });

  it("falls back safely to [jobDate] when endDate < jobDate", () => {
    assert.deepEqual(
      expandExtractedJobDates({
        jobDate: "2026-12-14",
        endDate: "2026-12-11",
      }),
      ["2026-12-14"]
    );
  });

  it("caps expansion at 14 days by default", () => {
    const result = expandExtractedJobDates({
      jobDate: "2026-12-01",
      endDate: "2026-12-31",
    });
    assert.equal(result.length, 14);
    assert.equal(result[0], "2026-12-01");
    assert.equal(result[13], "2026-12-14");
  });
});
