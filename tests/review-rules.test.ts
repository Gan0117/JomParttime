import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  allowedTagsFor,
  averageRating,
  countEndorsements,
  directionForRole,
  findInvalidTags,
  isReviewUnlocked,
} from "../shared/lib/review-rules";
import { submitReviewSchema } from "../shared/validations/review";

describe("isReviewUnlocked (FR-07.1)", () => {
  it("unlocks only after check-out or verification", () => {
    assert.equal(isReviewUnlocked("CHECKED_OUT"), true);
    assert.equal(isReviewUnlocked("VERIFIED"), true);
  });
  it("stays locked before check-out, while flagged, or without attendance", () => {
    for (const status of ["NOT_STARTED", "CHECKED_IN", "FLAGGED_FOR_REVIEW", null, undefined]) {
      assert.equal(isReviewUnlocked(status), false, String(status));
    }
  });
});

describe("direction and tags", () => {
  it("maps role to review direction", () => {
    assert.equal(directionForRole("WORKER"), "WORKER_TO_EMPLOYER");
    assert.equal(directionForRole("EMPLOYER"), "EMPLOYER_TO_WORKER");
  });
  it("uses a separate tag list per direction", () => {
    assert.ok(allowedTagsFor("EMPLOYER_TO_WORKER").includes("Zero FFK"));
    assert.ok(allowedTagsFor("WORKER_TO_EMPLOYER").includes("Prompt Payment"));
    assert.deepEqual(findInvalidTags("WORKER_TO_EMPLOYER", ["Zero FFK", "Clear Briefing"]), ["Zero FFK"]);
    assert.deepEqual(findInvalidTags("EMPLOYER_TO_WORKER", ["Punctual", "Reliable"]), []);
  });
});

describe("countEndorsements / averageRating", () => {
  it("counts each tag once per review, sorted by frequency then name", () => {
    assert.deepEqual(
      countEndorsements([["Punctual", "Punctual", "Reliable"], ["Punctual"], ["Fast Learner", "Reliable"]]),
      [
        { tag: "Punctual", count: 2 },
        { tag: "Reliable", count: 2 },
        { tag: "Fast Learner", count: 1 },
      ]
    );
  });
  it("rounds the mean to one decimal and returns null when empty", () => {
    assert.equal(averageRating([5, 4, 4]), 4.3);
    assert.equal(averageRating([]), null);
  });
});

describe("submitReviewSchema (TC-27..30)", () => {
  const base = { attendanceId: "att_1", direction: "EMPLOYER_TO_WORKER", rating: 5 };

  it("accepts a valid review and normalises empty comment and duplicate tags", () => {
    const parsed = submitReviewSchema.parse({ ...base, tags: ["Punctual", "Punctual"], comment: "  " });
    assert.deepEqual(parsed.tags, ["Punctual"]);
    assert.equal(parsed.comment, null);
  });
  it("rejects out-of-range or fractional ratings", () => {
    for (const rating of [0, 6, 3.5]) {
      assert.equal(submitReviewSchema.safeParse({ ...base, rating }).success, false, String(rating));
    }
  });
  it("rejects tags from the other direction", () => {
    assert.equal(submitReviewSchema.safeParse({ ...base, tags: ["Prompt Payment"] }).success, false);
  });
  it("rejects comments longer than 500 characters", () => {
    assert.equal(submitReviewSchema.safeParse({ ...base, comment: "x".repeat(501) }).success, false);
  });
});
