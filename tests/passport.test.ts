import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { redactPassportSections } from "../shared/lib/passport-rules";
import {
  type PublicPassportDto,
  updatePassportSettingsSchema,
} from "../shared/validations/passport";

const SAMPLE_PASSPORT: PublicPassportDto = {
  worker: {
    name: "Nurul Aina",
    headline: "Event Crew & Brand Ambassador",
    bio: "Bilingual promoter based in KL.",
    avatarUrl: null,
    skills: ["POS Handling", "Crowd Control"],
    languages: ["English", "Bahasa Melayu"],
    memberSince: "2026-01-01T00:00:00.000Z",
  },
  reputation: {
    averageRating: 4.8,
    totalReviews: 4,
    completedShifts: 6,
    verifiedHours: 48,
  },
  endorsements: [{ tag: "Punctual", count: 3 }],
  categories: [{ category: "Event Crew", count: 6 }],
  history: [
    {
      jobTitle: "Tech Expo Usher",
      companyName: "Kuala Lumpur Events Sdn Bhd",
      category: "Event Crew",
      shiftDate: "2026-12-01T02:00:00.000Z",
      hours: 8,
    },
  ],
  recentReviews: [
    {
      rating: 5,
      tags: ["Punctual"],
      comment: "Always on time.",
      jobTitle: "Tech Expo Usher",
      companyName: "Kuala Lumpur Events Sdn Bhd",
      shiftDate: "2026-12-01T02:00:00.000Z",
    },
  ],
  monthlyHours: [{ key: "2026-12", label: "Dec", value: 48, count: 6 }],
  ratingDistribution: [
    { stars: 5, count: 3 },
    { stars: 4, count: 1 },
    { stars: 3, count: 0 },
    { stars: 2, count: 0 },
    { stars: 1, count: 0 },
  ],
  networkShifts: [
    {
      jobTitle: "Tech Expo Usher",
      companyName: "Kuala Lumpur Events Sdn Bhd",
      category: "Event Crew",
      hours: 8,
    },
  ],
  visibility: {
    showSkills: true,
    showReviews: true,
    showHistory: true,
  },
};

describe("FR-08.8 updatePassportSettingsSchema partial updates", () => {
  it("accepts partial section toggles and rejects empty payloads", () => {
    assert.equal(updatePassportSettingsSchema.safeParse({ showSkills: false }).success, true);
    assert.equal(
      updatePassportSettingsSchema.safeParse({
        showSkills: true,
        showReviews: false,
        showHistory: false,
      }).success,
      true
    );
    assert.equal(updatePassportSettingsSchema.safeParse({}).success, false);
  });
});

describe("FR-08.8 redactPassportSections", () => {
  it("strips hidden sections server-side while keeping top-level reputation intact", () => {
    const redacted = redactPassportSections(SAMPLE_PASSPORT, {
      showSkills: false,
      showReviews: false,
      showHistory: false,
    });

    assert.deepEqual(redacted.worker.skills, []);
    assert.deepEqual(redacted.worker.languages, []);
    assert.deepEqual(redacted.recentReviews, []);
    assert.deepEqual(redacted.endorsements, []);
    assert.deepEqual(redacted.ratingDistribution, []);
    assert.deepEqual(redacted.history, []);
    assert.deepEqual(redacted.monthlyHours, []);
    assert.deepEqual(redacted.networkShifts, []);
    assert.deepEqual(redacted.categories, []);

    assert.deepEqual(redacted.reputation, SAMPLE_PASSPORT.reputation);
    assert.deepEqual(redacted.visibility, {
      showSkills: false,
      showReviews: false,
      showHistory: false,
    });
  });

  it("preserves all sections when visibility flags are true", () => {
    const visible = redactPassportSections(SAMPLE_PASSPORT, {
      showSkills: true,
      showReviews: true,
      showHistory: true,
    });

    assert.equal(visible.worker.skills.length, 2);
    assert.equal(visible.recentReviews.length, 1);
    assert.equal(visible.history.length, 1);
  });
});
