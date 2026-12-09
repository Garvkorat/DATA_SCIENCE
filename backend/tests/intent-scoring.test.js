import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { ACTIVITY_POINTS } from "../src/utils/activityRules.js";
import {
 calculateIntentScore,
 classifyIntentScore,
 isVerifiedHighIntentTransition
} from "../src/utils/intentScoring.js";
import Company from "../src/models/Company.js";
import Activity from "../src/models/Activity.js";
import Notification from "../src/models/Notification.js";
import { validateCompanyBody } from "../src/middleware/validateCompany.js";

const group = (eventType, count, associationType = "simulated") => ({ eventType, count, associationType });
function run(middleware, req) {
 let error = null;
 middleware(req, {}, nextError => { error = nextError || null; });
 return error;
}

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

test("Company schema stores a bounded score and intent category", () => {
 const id = new mongoose.Types.ObjectId();
 const valid = new Company({
  name: "ABC Jewellery", ownerUser: id, createdBy: id, updatedBy: id,
  intentScore: 50, intentCategory: "Medium Intent",
  intentScoreBreakdown: { uncappedScore: 50, cappedScore: 50, verifiedScore: 0 }
 });
 assert.equal(valid.validateSync(), undefined);
 const invalid = new Company({ name: "ABC Jewellery", ownerUser: id, createdBy: id, updatedBy: id, intentScore: 101 });
 assert.ok(invalid.validateSync().errors.intentScore);
});

test("Company API validation rejects client-owned intent fields", () => {
 const error = run(validateCompanyBody, { method: "PUT", body: { intentScore: 100 } });
 assert.equal(error.statusCode, 400);
});

test("Notification schema has a unique idempotency key", () => {
 const indexes = Notification.schema.indexes();
 const dedupeIndex = indexes.find(([keys]) => keys.dedupeKey === 1);
 assert.equal(dedupeIndex?.[1]?.unique, true);
});

test("rejects invalid event counts and unknown stored event types", () => {
 assert.throws(() => calculateIntentScore([group("pricing_page_visit", -1)]), /non-negative safe integers/);
 assert.throws(() => calculateIntentScore([group("unknown_event", 1)]), /Unsupported stored activity event/);
});

test("Activity schema has a unique idempotency key index", () => {
 const indexes = Activity.schema.indexes();
 const idempotencyIndex = indexes.find(([keys]) => keys.idempotencyKey === 1);
 assert.equal(idempotencyIndex?.[1]?.unique, true);
});
