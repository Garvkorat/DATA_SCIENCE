import test from "node:test";
import assert from "node:assert/strict";
import { validateActivityPayload } from "../src/middleware/validateActivity.js";
import { ACTIVITY_POINTS } from "../src/utils/activityRules.js";

const valid = {
 visitorId: "visitor_demo_123456789",
 sessionId: "session_demo_123456789",
 eventType: "pricing_page_visit",
 page: "pricing",
 idempotencyKey: "a9f2d72c-7f38-4c2d-9b2e-5c91e6f71f31",
 occurredAt: new Date().toISOString()
};

test("server activity map contains the six architecture weights", () => {
 assert.deepEqual(ACTIVITY_POINTS, {
  homepage_visit: 5, product_page_visit: 10, pricing_page_visit: 20,
  brochure_download: 15, contact_form_submission: 30, repeated_visit: 10
 });
});

test("accepts a valid pricing visit without client-supplied points", () => {
 const result = validateActivityPayload(valid);
 assert.equal(result.eventType, "pricing_page_visit");
 assert.equal(result.page, "pricing");
 assert.equal("points" in result, false);
});

test("rejects client-supplied points and protected fields", () => {
 assert.throws(() => validateActivityPayload({ ...valid, points: 999 }), /Unexpected or protected field/);
});

test("rejects client attempts to submit the server-only repeated_visit event", () => {
 assert.throws(() => validateActivityPayload({ ...valid, eventType: "repeated_visit" }), /Unsupported eventType/);
});

test("rejects a mismatched event and page", () => {
 assert.throws(() => validateActivityPayload({ ...valid, page: "home" }), /page does not match/);
});

test("rejects malformed IDs and stale timestamps", () => {
 assert.throws(() => validateActivityPayload({ ...valid, visitorId: "abc" }), /visitorId/);
 assert.throws(() => validateActivityPayload({ ...valid, occurredAt: "2020-01-01T00:00:00.000Z" }), /within the last 24 hours/);
});

test("rejects malformed company references", () => {
 assert.throws(() => validateActivityPayload({ ...valid, companyId: "not-an-object-id" }), /Invalid companyId/);
});
