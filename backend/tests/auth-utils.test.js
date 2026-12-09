import test from "node:test";
import assert from "node:assert/strict";
import { createCsrfToken, safeEqual, hashSessionId, createAccessToken, verifyAccessToken } from "../src/utils/auth.js";
test("CSRF tokens are random and safely compared", () => { const a = createCsrfToken(), b = createCsrfToken(); assert.notEqual(a, b); assert.equal(safeEqual(a, a), true); assert.equal(safeEqual(a, b), false); assert.equal(safeEqual(a, undefined), false); });
test("session IDs are stored as one-way SHA-256 hashes", () => { assert.equal(hashSessionId("session").length, 64); assert.notEqual(hashSessionId("session"), "session"); });
test("JWT contains signed subject/session claims", () => { const token = createAccessToken("507f1f77bcf86cd799439011", "session-id"); const decoded = verifyAccessToken(token); assert.equal(decoded.sub, "507f1f77bcf86cd799439011"); assert.equal(decoded.sid, "session-id"); });
