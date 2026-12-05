import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildWhatsAppUrl,
  canEmployerDecide,
  canRequestCancellation,
  canRespondToCancelRequest,
  canTransitionJobStatus,
  canWorkerWithdraw,
  getApplyBlockReason,
  getMytDayRange,
  normalizeMalaysianPhone,
  resolveCancellationDecision,
} from "@/shared/lib/job-rules";
import {
  createJobSchema,
  updateApplicationStatusSchema,
  updateEmployerProfileSchema,
} from "@/shared/validations/job";

const now = new Date("2026-12-05T12:00:00+08:00");
const future = new Date("2026-12-12T09:00:00+08:00");

describe("Marketplace job status transitions", () => {
  it("allows DRAFT→OPEN, OPEN↔CLOSED and cancellation", () => {
    assert.equal(canTransitionJobStatus("DRAFT", "OPEN"), true);
    assert.equal(canTransitionJobStatus("OPEN", "CLOSED"), true);
    assert.equal(canTransitionJobStatus("CLOSED", "OPEN"), true);
    assert.equal(canTransitionJobStatus("OPEN", "CANCELLED"), true);
  });

  it("treats CANCELLED as terminal and blocks OPEN→DRAFT", () => {
    assert.equal(canTransitionJobStatus("CANCELLED", "OPEN"), false);
    assert.equal(canTransitionJobStatus("OPEN", "DRAFT"), false);
  });
});

describe("Apply eligibility (FR-03 / §21)", () => {
  it("allows applying to an OPEN future shift", () => {
    assert.equal(getApplyBlockReason({ status: "OPEN", startAt: future }, now), null);
  });

  it("rejects closed jobs (TC: closed jobs cannot receive applications)", () => {
    assert.equal(getApplyBlockReason({ status: "CLOSED", startAt: future }, now), "JOB_NOT_OPEN");
    assert.equal(getApplyBlockReason({ status: "DRAFT", startAt: future }, now), "JOB_NOT_OPEN");
  });

  it("rejects shifts that already started", () => {
    assert.equal(
      getApplyBlockReason({ status: "OPEN", startAt: new Date("2026-12-05T11:00:00+08:00") }, now),
      "JOB_STARTED"
    );
  });
});

describe("Application decisions & mutual cancellation", () => {
  it("lets workers withdraw pending directly, and blocks unilateral withdrawal on accepted shifts", () => {
    assert.equal(canWorkerWithdraw("PENDING", null), true);
    assert.equal(canWorkerWithdraw("ACCEPTED", "NOT_STARTED"), false);
    assert.equal(canWorkerWithdraw("ACCEPTED", "CHECKED_IN"), false);
    assert.equal(canWorkerWithdraw("REJECTED", null), false);
  });

  it("lets employers accept/reject pending and blocks deciding on withdrawn or unilaterally unselecting accepted", () => {
    assert.equal(canEmployerDecide("PENDING", "ACCEPTED", null), true);
    assert.equal(canEmployerDecide("PENDING", "REJECTED", null), true);
    assert.equal(canEmployerDecide("WITHDRAWN", "ACCEPTED", null), false);
    assert.equal(canEmployerDecide("ACCEPTED", "ACCEPTED", null), false);
    assert.equal(canEmployerDecide("ACCEPTED", "REJECTED", "NOT_STARTED"), false);
    assert.equal(canEmployerDecide("ACCEPTED", "REJECTED", "CHECKED_OUT"), false);
  });

  it("allows requesting cancellation only on ACCEPTED shifts before check-in with no pending request", () => {
    assert.equal(canRequestCancellation("ACCEPTED", null, null), true);
    assert.equal(canRequestCancellation("ACCEPTED", "NOT_STARTED", "REJECTED"), true);
    assert.equal(canRequestCancellation("ACCEPTED", "NOT_STARTED", "PENDING"), false);
    assert.equal(canRequestCancellation("ACCEPTED", "CHECKED_IN", null), false);
    assert.equal(canRequestCancellation("PENDING", null, null), false);
  });

  it("enforces strict counterparty-only approval/rejection and resolves final statuses cleanly", () => {
    assert.equal(canRespondToCancelRequest("EMPLOYER", "WORKER", "PENDING"), true);
    assert.equal(canRespondToCancelRequest("WORKER", "WORKER", "PENDING"), false);
    assert.equal(canRespondToCancelRequest("WORKER", "EMPLOYER", "PENDING"), true);
    assert.equal(canRespondToCancelRequest("EMPLOYER", "EMPLOYER", "PENDING"), false);
    assert.equal(canRespondToCancelRequest("EMPLOYER", "WORKER", "APPROVED"), false);

    assert.deepEqual(resolveCancellationDecision("WORKER", "APPROVE"), {
      cancelRequestStatus: "APPROVED",
      nextApplicationStatus: "WITHDRAWN",
    });
    assert.deepEqual(resolveCancellationDecision("EMPLOYER", "APPROVE"), {
      cancelRequestStatus: "APPROVED",
      nextApplicationStatus: "REJECTED",
    });
    assert.deepEqual(resolveCancellationDecision("WORKER", "REJECT"), {
      cancelRequestStatus: "REJECTED",
      nextApplicationStatus: "ACCEPTED",
    });
  });
});

describe("wa.me coordination link", () => {
  it("normalises Malaysian numbers to country code 60", () => {
    assert.equal(normalizeMalaysianPhone("012-345 6789"), "60123456789");
    assert.equal(normalizeMalaysianPhone("+60 12-345 6789"), "60123456789");
    assert.equal(normalizeMalaysianPhone("0060123456789"), "60123456789");
    assert.equal(normalizeMalaysianPhone("123456789"), "60123456789");
  });

  it("returns null for missing or invalid phones", () => {
    assert.equal(normalizeMalaysianPhone(null), null);
    assert.equal(normalizeMalaysianPhone("12"), null);
    assert.equal(buildWhatsAppUrl("", "hi"), null);
  });

  it("encodes the prefilled message", () => {
    assert.equal(
      buildWhatsAppUrl("0123456789", "Hi Aina & team"),
      "https://wa.me/60123456789?text=Hi%20Aina%20%26%20team"
    );
  });
});

describe("Job validation schemas", () => {
  const base = {
    title: "KLCC Brand Promoter",
    description: "Sample distribution",
    venue: "Suria KLCC",
    jobDate: "2026-12-13",
    startTime: "10:00",
    endTime: "20:00",
    requiredWorkers: 4,
  };

  it("accepts a valid job and defaults publish to true", () => {
    const parsed = createJobSchema.parse(base);
    assert.equal(parsed.publish, true);
  });

  it("rejects end time before start time (job_valid_time_range)", () => {
    const result = createJobSchema.safeParse({ ...base, startTime: "18:00", endTime: "10:00" });
    assert.equal(result.success, false);
  });

  it("only allows ACCEPTED, REJECTED or WITHDRAWN as status updates", () => {
    assert.equal(updateApplicationStatusSchema.safeParse({ status: "PENDING" }).success, false);
    assert.equal(updateApplicationStatusSchema.safeParse({ status: "ACCEPTED" }).success, true);
  });

  it("normalises an empty employer website to null", () => {
    const parsed = updateEmployerProfileSchema.parse({ companyName: "JomEvents Sdn Bhd", website: "" });
    assert.equal(parsed.website, null);
  });

  it("computes a MYT day range for date filters", () => {
    const { start, end } = getMytDayRange("2026-12-13");
    assert.equal(start.toISOString(), "2026-12-12T16:00:00.000Z");
    assert.equal(end.toISOString(), "2026-12-13T16:00:00.000Z");
  });

  it("treats address, dressCode, and instructions as optional and normalises empty strings to null", () => {
    const parsed = createJobSchema.parse({
      ...base,
      address: "",
      dressCode: "   ",
      instructions: "",
    });
    assert.equal(parsed.address, null);
    assert.equal(parsed.dressCode, null);
    assert.equal(parsed.instructions, null);

    const omitted = createJobSchema.parse(base);
    assert.equal(omitted.address, undefined);
    assert.equal(omitted.dressCode, undefined);
    assert.equal(omitted.instructions, undefined);
  });

  it("supports multi-date endDate ranges and jobDates up to 14 days", () => {
    const parsed = createJobSchema.parse({
      ...base,
      endDate: "2026-12-16",
      jobDates: ["2026-12-13", "2026-12-14", "2026-12-20"],
    });
    assert.equal(parsed.endDate, "2026-12-16");
    assert.deepEqual(parsed.jobDates, ["2026-12-13", "2026-12-14", "2026-12-20"]);

    const badRange = createJobSchema.safeParse({
      ...base,
      endDate: "2026-12-12",
    });
    assert.equal(badRange.success, false);

    const tooManyDates = createJobSchema.safeParse({
      ...base,
      jobDates: Array.from({ length: 15 }, (_, idx) => `2026-12-${String(idx + 1).padStart(2, "0")}`),
    });
    assert.equal(tooManyDates.success, false);
  });
});
