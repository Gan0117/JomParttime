import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canUseTelegramInlineUrl,
  formatEmployerDraftReply,
  formatTelegramCaptureReply,
  formatTelegramMissingInfoReply,
  parseRequiredWorkersFromText,
  parseTelegramCommand,
  validateMinimalTelegramJobInfo,
} from "@/shared/lib/telegram-utils";

describe("Telegram Bot Command & Reply Helpers", () => {
  it("parses /start <token> and /link <token> commands", () => {
    assert.deepEqual(parseTelegramCommand("/start tok_abc123"), {
      type: "LINK",
      token: "tok_abc123",
    });
    assert.deepEqual(parseTelegramCommand("/link@JomParttimeBot tok_xyz"), {
      type: "LINK",
      token: "tok_xyz",
    });
    assert.deepEqual(parseTelegramCommand("/start"), {
      type: "START_NO_TOKEN",
    });
  });

  it("parses /unlink and normal job messages", () => {
    assert.deepEqual(parseTelegramCommand("/unlink"), { type: "UNLINK" });
    assert.deepEqual(
      parseTelegramCommand("esok 10am-6pm Mid Valley RM13/hr"),
      {
        type: "MESSAGE",
        text: "esok 10am-6pm Mid Valley RM13/hr",
      }
    );
  });

  it("formats structured reply with conflict and schedule change notices", () => {
    const reply = formatTelegramCaptureReply({
      extraction: {
        documentType: "EXTERNAL_JOB_COMMITMENT",
        jobTitle: "Event Crew",
        companyName: null,
        jobDate: "2026-12-05",
        endDate: null,
        jobDates: [],
        startTime: "10:00",
        endTime: "18:00",
        venue: "Mid Valley Megamall",
        address: null,
        hourlyRate: 13,
        totalPayment: null,
        payUnit: "HOURLY",
        currency: "MYR",
        dressCode: "Black tee",
        reportingInstructions: null,
        neededPax: null,
        paymentTerm: null,
        jobScope: null,
        requiredSkills: [],
        contactPerson: null,
        contactInformation: null,
        sourceLanguage: ["Manglish"],
        commitmentStatus: "PENDING_CONFIRMATION",
        missingFields: [],
        ambiguities: [],
        confidence: 0.94,
        requiresUserConfirmation: true,
      },
      conflicts: [
        {
          id: "app-1",
          source: "MARKETPLACE",
          title: "KLCC Brand Promoter",
          venue: "Suria KLCC",
          startAt: "2026-12-05T10:00:00+08:00",
          endAt: "2026-12-05T16:00:00+08:00",
          status: "ACCEPTED",
        },
      ],
      scheduleChange: {
        changeDetected: true,
        matchedCommitmentId: "cap-1",
        changedFields: [],
        changeType: "RESCHEDULE",
        confidence: 0.9,
        requiresConfirmation: true,
      },
      botPageUrl: "http://localhost:3000/bot",
    });

    assert.ok(reply.includes("Event Crew"));
    assert.ok(reply.includes("2026-12-05"));
    assert.ok(reply.includes("MYR 13/hr"));
    assert.ok(reply.includes("Conflict Warning"));
    assert.ok(reply.includes("Schedule Change (RESCHEDULE)"));
    assert.ok(reply.includes("http://localhost:3000/bot"));
    assert.equal(canUseTelegramInlineUrl("http://localhost:3000/bot"), false);
    assert.equal(canUseTelegramInlineUrl("https://jomparttime.my/bot"), true);
  });

  it("formats multi-day shift summary clearly", () => {
    const reply = formatTelegramCaptureReply({
      extraction: {
        documentType: "EXTERNAL_JOB_COMMITMENT",
        jobTitle: "Event Crew",
        companyName: null,
        jobDate: "2026-12-11",
        endDate: "2026-12-14",
        jobDates: [
          "2026-12-11",
          "2026-12-12",
          "2026-12-13",
          "2026-12-14",
        ],
        startTime: "10:00",
        endTime: "22:00",
        venue: "SKS City Mall",
        address: null,
        hourlyRate: null,
        totalPayment: 150,
        payUnit: "DAILY",
        currency: "MYR",
        dressCode: null,
        reportingInstructions: null,
        neededPax: null,
        paymentTerm: null,
        jobScope: null,
        requiredSkills: [],
        contactPerson: null,
        contactInformation: null,
        sourceLanguage: ["English"],
        commitmentStatus: "PENDING_CONFIRMATION",
        missingFields: [],
        ambiguities: [],
        confidence: 0.92,
        requiresUserConfirmation: true,
      },
      conflicts: [],
      scheduleChange: null,
      botPageUrl: "https://jom-parttime.vercel.app/bot",
    });

    assert.ok(reply.includes("4 Shifts Captured (Pending Confirmation)"));
    assert.ok(reply.includes("2026-12-11 to 2026-12-14 (4 days)"));
    assert.ok(reply.includes("10:00–22:00 MYT (daily)"));
    assert.ok(reply.includes("MYR 150/day"));
  });

  it('formats multi-day total pay as "MYR 900 total" (never /day)', () => {
    const reply = formatTelegramCaptureReply({
      extraction: {
        documentType: "EXTERNAL_JOB_COMMITMENT",
        jobTitle: "Event Crew",
        companyName: null,
        jobDate: "2026-12-11",
        endDate: "2026-12-17",
        jobDates: [
          "2026-12-11",
          "2026-12-12",
          "2026-12-13",
          "2026-12-14",
          "2026-12-15",
          "2026-12-16",
          "2026-12-17",
        ],
        startTime: "10:00",
        endTime: "22:00",
        venue: "Mid Valley Megamall",
        address: null,
        hourlyRate: null,
        totalPayment: 900,
        payUnit: "TOTAL",
        currency: "MYR",
        dressCode: null,
        reportingInstructions: null,
        neededPax: null,
        paymentTerm: null,
        jobScope: null,
        requiredSkills: [],
        contactPerson: null,
        contactInformation: null,
        sourceLanguage: ["English"],
        commitmentStatus: "PENDING_CONFIRMATION",
        missingFields: [],
        ambiguities: [],
        confidence: 0.94,
        requiresUserConfirmation: true,
      },
      originalText: "11-17 Dec 10am-10pm Mid Valley RM900 in total",
      conflicts: [],
      scheduleChange: null,
      botPageUrl: "https://jom-parttime.vercel.app/bot",
    });

    assert.ok(reply.includes("7 Shifts Captured (Pending Confirmation)"));
    assert.ok(reply.includes("MYR 900 total"));
    assert.ok(!reply.includes("MYR 900/day"));
  });

  it("parses employer link (/start emp_<id>) and /roster or /shifts commands", () => {
    assert.deepEqual(parseTelegramCommand("/start emp_clx123"), {
      type: "LINK_EMPLOYER",
      employerProfileId: "clx123",
    });
    assert.deepEqual(parseTelegramCommand("/link@JomParttimeBot emp_abc99"), {
      type: "LINK_EMPLOYER",
      employerProfileId: "abc99",
    });
    assert.deepEqual(parseTelegramCommand("/roster"), { type: "ROSTER" });
    assert.deepEqual(parseTelegramCommand("/shifts"), { type: "ROSTER" });
    assert.equal(
      parseRequiredWorkersFromText("Need 5 event crew 15-17 Dec @Sunway"),
      5
    );
  });

  it("formats employer draft reply explicitly as DRAFT pending employer approval", () => {
    const reply = formatEmployerDraftReply({
      jobCount: 3,
      title: "Event Crew",
      dates: ["2026-12-15", "2026-12-16", "2026-12-17"],
      startTime: "10:00",
      endTime: "20:00",
      venue: "Sunway Pyramid",
      payLabel: "MYR 15/hr",
      requiredWorkers: 5,
      defaultedDateTime: false,
      botPageUrl: "https://jom-parttime.vercel.app/bot",
    });

    assert.ok(reply.includes("Pending Employer Approval"));
    assert.ok(reply.includes("DRAFT"));
    assert.ok(reply.includes("5 pax"));
    assert.ok(reply.includes("MYR 15/hr"));
  });

  it("enforces 4-field minimum info gate (rejects missing time or bare pay without unit, accepts complete)", () => {
    const baseExtraction = {
      documentType: "EXTERNAL_JOB_COMMITMENT" as const,
      jobTitle: "Event Crew",
      companyName: null,
      jobDate: "2026-12-12",
      endDate: "2026-12-13",
      jobDates: ["2026-12-12", "2026-12-13"],
      startTime: "10:00",
      endTime: "20:00",
      venue: "Mid Valley",
      address: null,
      hourlyRate: null,
      totalPayment: 150,
      payUnit: "DAILY" as const,
      currency: "MYR",
      dressCode: null,
      reportingInstructions: null,
      neededPax: null,
      paymentTerm: null,
      jobScope: null,
      requiredSkills: [],
      contactPerson: null,
      contactInformation: null,
      sourceLanguage: ["English"],
      commitmentStatus: "PENDING_CONFIRMATION" as const,
      missingFields: [],
      ambiguities: [],
      confidence: 0.9,
      requiresUserConfirmation: true as const,
    };

    const missingTime = validateMinimalTelegramJobInfo(
      { ...baseExtraction, startTime: null },
      ["2026-12-12"],
      "12 Dec @Mid Valley RM150/day"
    );
    assert.equal(missingTime.valid, false);
    assert.ok(missingTime.missing.some((m) => m.includes("Working Time")));

    const missingUnit = validateMinimalTelegramJobInfo(
      { ...baseExtraction, payUnit: null, totalPayment: 150 },
      ["2026-12-12"],
      "12 Dec 10am-8pm @Mid Valley RM150"
    );
    assert.equal(missingUnit.valid, false);
    assert.ok(missingUnit.missing.some((m) => m.includes("Wages unit")));

    const formattedErr = formatTelegramMissingInfoReply(missingUnit.missing);
    assert.ok(formattedErr.includes("Not saved yet"));
    assert.ok(formattedErr.includes("per hour / per day / total"));

    const complete = validateMinimalTelegramJobInfo(
      baseExtraction,
      ["2026-12-12", "2026-12-13"],
      "12-13 Dec 10am-8pm @Mid Valley RM150/day"
    );
    assert.equal(complete.valid, true);
    assert.deepEqual(complete.missing, []);
  });
});
