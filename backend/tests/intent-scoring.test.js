import test from "node:test";
import assert from "node:assert/strict";
import { ACTIVITY_POINTS } from "../src/utils/activityRules.js";
import {
 calculateIntentScore,
 classifyIntentScore,
 isVerifiedHighIntentTransition
} from "../src/utils/intentScoring.js";

const group = (eventType, count, associationType = "simulated") => ({ eventType, count, associationType });

test("uses the exact six architecture point values", () => {
 assert.deepEqual(ACTIVITY_POINTS, {
  homepage_visit: 5,
  product_page_visit: 10,
  pricing_page_visit: 20,
  brochure_download: 15,
  contact_form_submission: 30,
  repeated_visit: 10
 });
});

test("ABC Jewellery example calculates 50 and Medium Intent", () => {
 const result = calculateIntentScore([
  group("homepage_visit", 1),
  group("product_page_visit", 1),
  group("pricing_page_visit", 1),
  group("brochure_download", 1)
 ]);
 assert.equal(result.score, 50);
 assert.equal(result.category, "Medium Intent");
 assert.equal(result.breakdown.uncappedScore, 50);
 assert.equal(result.breakdown.totalActivities, 4);
});

test("classifies every required threshold boundary", () => {
 assert.equal(classifyIntentScore(0), "Low Intent");
 assert.equal(classifyIntentScore(39), "Low Intent");
 assert.equal(classifyIntentScore(40), "Medium Intent");
 assert.equal(classifyIntentScore(69), "Medium Intent");
 assert.equal(classifyIntentScore(70), "High Intent");
 assert.equal(classifyIntentScore(100), "High Intent");
});

test("caps a score above 100 while retaining the uncapped breakdown", () => {
 const result = calculateIntentScore([group("contact_form_submission", 4)]);
 assert.equal(result.score, 100);
 assert.equal(result.category, "High Intent");
 assert.equal(result.breakdown.uncappedScore, 120);
 assert.equal(result.breakdown.cappedScore, 100);
});

test("empty activity history produces zero and Low Intent", () => {
 const result = calculateIntentScore([]);
 assert.equal(result.score, 0);
 assert.equal(result.category, "Low Intent");
 assert.equal(result.breakdown.totalActivities, 0);
});

test("recalculating the same stored activity groups is idempotent", () => {
 const activities = [group("homepage_visit", 1), group("pricing_page_visit", 2)];
 const first = calculateIntentScore(activities);
 const second = calculateIntentScore(activities);
 assert.deepEqual(second, first);
 assert.equal(second.score, 45);
});

test("breakdown separates simulated from verified activities", () => {
 const result = calculateIntentScore([
  group("pricing_page_visit", 2, "verified"),
  group("homepage_visit", 1, "simulated")
 ]);
 assert.equal(result.score, 45);
 assert.equal(result.breakdown.verifiedScore, 40);
 assert.equal(result.breakdown.verifiedActivityCount, 2);
 assert.equal(result.breakdown.simulatedActivityCount, 1);
});

test("high-intent notification requires a verified score transition to 70", () => {
 assert.equal(isVerifiedHighIntentTransition(69, 70), true);
 assert.equal(isVerifiedHighIntentTransition(70, 80), false);
 assert.equal(isVerifiedHighIntentTransition(69, 69), false);
 assert.equal(isVerifiedHighIntentTransition(0, 100), true);
});
