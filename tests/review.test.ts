import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canReportReview, resolveModerationOutcome } from "../shared/lib/review-rules";
import { moderateReviewSchema, reportReviewSchema } from "../shared/validations/review";

describe("FR-07.10 reportReviewSchema", () => {
  it("accepts valid reasons between 5 and 300 characters", () => {
    const parsed = reportReviewSchema.safeParse({
      reason: "  Incorrect attendance claim in review comment.  ",
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.reason, "Incorrect attendance claim in review comment.");
    }
  });

  it("rejects reasons shorter than 5 or longer than 300 characters", () => {
    assert.equal(reportReviewSchema.safeParse({ reason: "bad" }).success, false);
    assert.equal(reportReviewSchema.safeParse({ reason: "    " }).success, false);
    assert.equal(reportReviewSchema.safeParse({ reason: "x".repeat(301) }).success, false);
  });
});

describe("FR-07.11 moderateReviewSchema", () => {
  it("accepts UPHELD and REMOVED with optional note", () => {
    assert.equal(
      moderateReviewSchema.safeParse({ decision: "UPHELD", note: "Verified against logs." }).success,
      true
    );
    assert.equal(moderateReviewSchema.safeParse({ decision: "REMOVED" }).success, true);
  });

  it("rejects invalid decisions or overly long notes", () => {
    assert.equal(moderateReviewSchema.safeParse({ decision: "PENDING" }).success, false);
    assert.equal(
      moderateReviewSchema.safeParse({ decision: "REMOVED", note: "n".repeat(301) }).success,
      false
    );
  });
});

describe("FR-07.10/11 recipient-only report authorization & moderation outcome", () => {
  it("allows only the subject/recipient of a published review to report it", () => {
    // Worker can report EMPLOYER_TO_WORKER review about them
    assert.equal(
      canReportReview({
        direction: "EMPLOYER_TO_WORKER",
        callerWorkerId: "worker_1",
        callerEmployerId: null,
        reviewWorkerId: "worker_1",
        reviewEmployerId: "emp_1",
        isPublished: true,
      }),
      true
    );

    // Author employer cannot report their own EMPLOYER_TO_WORKER review
    assert.equal(
      canReportReview({
        direction: "EMPLOYER_TO_WORKER",
        callerWorkerId: null,
        callerEmployerId: "emp_1",
        reviewWorkerId: "worker_1",
        reviewEmployerId: "emp_1",
        isPublished: true,
      }),
      false
    );

    // Unrelated worker cannot report
    assert.equal(
      canReportReview({
        direction: "EMPLOYER_TO_WORKER",
        callerWorkerId: "worker_2",
        callerEmployerId: null,
        reviewWorkerId: "worker_1",
        reviewEmployerId: "emp_1",
        isPublished: true,
      }),
      false
    );

    // Employer can report WORKER_TO_EMPLOYER review about them
    assert.equal(
      canReportReview({
        direction: "WORKER_TO_EMPLOYER",
        callerWorkerId: null,
        callerEmployerId: "emp_1",
        reviewWorkerId: "worker_1",
        reviewEmployerId: "emp_1",
        isPublished: true,
      }),
      true
    );

    // Unpublished reviews cannot be reported
    assert.equal(
      canReportReview({
        direction: "EMPLOYER_TO_WORKER",
        callerWorkerId: "worker_1",
        callerEmployerId: null,
        reviewWorkerId: "worker_1",
        reviewEmployerId: "emp_1",
        isPublished: false,
      }),
      false
    );
  });

  it("maps REMOVED to isPublished: false and UPHELD to isPublished: true", () => {
    assert.deepEqual(resolveModerationOutcome("REMOVED"), {
      moderationStatus: "REMOVED",
      isPublished: false,
    });
    assert.deepEqual(resolveModerationOutcome("UPHELD"), {
      moderationStatus: "UPHELD",
      isPublished: true,
    });
  });
});
