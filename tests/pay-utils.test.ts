import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  detectPayUnitFromText,
  resolvePayDisplay,
} from "@/shared/lib/pay-utils";

describe("Malaysian Pay Unit Resolver", () => {
  it('resolves "RM13/hr" to MYR 13/hr (HOURLY)', () => {
    const res = resolvePayDisplay({
      hourlyRate: 13,
      totalPayment: null,
      payUnit: "HOURLY",
      originalText: "esok 10am-6pm Mid Valley RM13/hr",
    });
    assert.deepEqual(res, { unit: "HOURLY", amount: 13, label: "MYR 13/hr" });
  });

  it('resolves "RM150/day" across 4 days to MYR 150/day (DAILY)', () => {
    const res = resolvePayDisplay({
      hourlyRate: null,
      totalPayment: 150,
      payUnit: "DAILY",
      originalText: "11-14 Dec 10am-10pm @SKS city mall RM150/day",
      shiftDays: 4,
    });
    assert.deepEqual(res, { unit: "DAILY", amount: 150, label: "MYR 150/day" });
  });

  it('resolves "RM900 in total" across 7 days to MYR 900 total (NEVER /day)', () => {
    const res = resolvePayDisplay({
      hourlyRate: null,
      totalPayment: 900,
      payUnit: "TOTAL",
      originalText: "11-17 Dec event crew RM900 in total",
      shiftDays: 7,
    });
    assert.deepEqual(res, { unit: "TOTAL", amount: 900, label: "MYR 900 total" });
  });

  it('resolves Malay cue "RM150 sehari" to MYR 150/day (DAILY)', () => {
    assert.equal(detectPayUnitFromText("event crew RM150 sehari"), "DAILY");
    const res = resolvePayDisplay({
      hourlyRate: null,
      totalPayment: 150,
      originalText: "event crew RM150 sehari",
    });
    assert.deepEqual(res, { unit: "DAILY", amount: 150, label: "MYR 150/day" });
  });

  it('resolves "RM800 lump sum" to MYR 800 total (TOTAL)', () => {
    const res = resolvePayDisplay({
      hourlyRate: null,
      totalPayment: 800,
      originalText: "3 days roadshow RM800 lump sum",
      shiftDays: 3,
    });
    assert.deepEqual(res, { unit: "TOTAL", amount: 800, label: "MYR 800 total" });
  });

  it("overrides wrong LLM payUnit when explicit text cue says total", () => {
    const res = resolvePayDisplay({
      hourlyRate: null,
      totalPayment: 900,
      payUnit: "DAILY",
      originalText: "7 days fair RM900 in total",
      shiftDays: 7,
    });
    assert.deepEqual(res, { unit: "TOTAL", amount: 900, label: "MYR 900 total" });
  });
});
