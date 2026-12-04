import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { countCategories, getPassportCompletion, sumVerifiedHours } from "../shared/lib/passport-rules";
import { averageRating, countEndorsements } from "../shared/lib/review-rules";
import { updatePassportSettingsSchema } from "../shared/validations/passport";

describe("sumVerifiedHours (TC-33)", () => {
  it("sums verified hours and ignores missing or invalid values", () => {
    assert.equal(sumVerifiedHours([7.5, 8, null, undefined, 4.25]), 19.8);
    assert.equal(sumVerifiedHours([-3, 0]), 0);
    assert.equal(sumVerifiedHours([]), 0);
  });
});

describe("public rating aggregation (TC-34)", () => {
  it("averages published ratings and counts endorsement tags", () => {
    assert.equal(averageRating([5, 5, 4, 3]), 4.3);
    assert.deepEqual(countEndorsements([["Punctual", "Zero FFK"], ["Punctual"]]).slice(0, 1), [
      { tag: "Punctual", count: 2 },
    ]);
  });
});

describe("countCategories", () => {
  it("groups missing categories as General and sorts by frequency", () => {
    assert.deepEqual(countCategories(["Event Crew", null, "Event Crew", " ", "Promoter"]), [
      { category: "Event Crew", count: 2 },
      { category: "General", count: 2 },
      { category: "Promoter", count: 1 },
    ]);
  });
});

describe("getPassportCompletion", () => {
  const empty = {
    hasPhoto: false,
    headline: null,
    bio: "  ",
    skills: [],
    languages: [],
    completedShifts: 0,
    totalReviews: 0,
  };

  it("is 0% for an empty profile and 100% when every item is done", () => {
    assert.equal(getPassportCompletion(empty).percent, 0);
    const full = getPassportCompletion({
      hasPhoto: true,
      headline: "Event crew",
      bio: "Hi",
      skills: ["Ushering"],
      languages: ["English"],
      completedShifts: 1,
      totalReviews: 1,
    });
    assert.equal(full.percent, 100);
    assert.ok(full.items.every((item) => item.done));
  });

  it("rounds partial progress", () => {
    assert.equal(getPassportCompletion({ ...empty, headline: "Crew", skills: ["Setup"] }).percent, 29);
  });
});

describe("updatePassportSettingsSchema (TC-31/32 visibility)", () => {
  it("requires a boolean", () => {
    assert.equal(updatePassportSettingsSchema.safeParse({ isPassportPublic: false }).success, true);
    assert.equal(updatePassportSettingsSchema.safeParse({ isPassportPublic: "no" }).success, false);
    assert.equal(updatePassportSettingsSchema.safeParse({}).success, false);
  });
});
