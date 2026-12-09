import test from "node:test";
import assert from "node:assert/strict";
import { CAMPAIGN_STATUSES } from "../src/models/Campaign.js";
import { buildCampaignCriteriaFilter, calculateCampaignConversionRate } from "../src/utils/campaignRules.js";
test("campaign statuses are fixed and documented", () => assert.deepEqual(CAMPAIGN_STATUSES, ["Draft", "Scheduled", "Active", "Completed", "Archived"]));
test("target criteria always exclude archived companies and use minimum intent", () => {
 const filter = buildCampaignCriteriaFilter({ industry: "Jewellery", location: "India", minIntentScore: 60, companySizes: ["Medium", "Large"], accountStatuses: ["Prospect"] });
 assert.equal(filter.isArchived, false); assert.equal(filter.intentScore.$gte, 60); assert.deepEqual(filter.companySize.$in, ["Medium", "Large"]); assert.deepEqual(filter.accountStatus.$in, ["Prospect"]);
 assert.equal(filter.industry.test("jewellery"), true); assert.equal(filter.industry.test("Retail"), false); assert.equal(filter.location.test("Ahmedabad, India"), true);
});
test("empty optional criteria do not restrict company size or status", () => {
 const filter = buildCampaignCriteriaFilter({ minIntentScore: 0, companySizes: [], accountStatuses: [] });
 assert.equal(filter.companySize, undefined); assert.equal(filter.accountStatus, undefined);
});
test("conversion rate uses campaign-attributed enquiries as denominator", () => {
 assert.equal(calculateCampaignConversionRate(2, 8), 25); assert.equal(calculateCampaignConversionRate(0, 0), 0);
});
test("invalid conversion counts cannot create negative or above-100 rates", () => {
 assert.throws(() => calculateCampaignConversionRate(-1, 5)); assert.throws(() => calculateCampaignConversionRate(6, 5));
});

import { validateCampaignBody } from "../src/middleware/validateCampaign.js";
import Campaign from "../src/models/Campaign.js";
import CampaignAccount from "../src/models/CampaignAccount.js";
import Lead from "../src/models/Lead.js";
function runValidation(body, method = "POST") {
 const req = { body, method }; let error = null;
 validateCampaignBody(req, {}, nextError => { error = nextError || null; });
 return { error, validatedBody: req.validatedBody };
}
const validCampaign = { name: "Jewellery Growth", targetCriteria: { industry: "Jewellery", location: "India", minIntentScore: 60, companySizes: ["Medium", "Large"], accountStatuses: ["Prospect"] }, startsAt: "2026-12-10T00:00:00.000Z", endsAt: "2027-01-31T23:59:59.000Z" };
test("campaign request validates required fields and date range", () => {
 const result = runValidation(validCampaign);
 assert.equal(result.error, null); assert.equal(result.validatedBody.targetCriteria.minIntentScore, 60);
});
test("campaign rejects end date equal to or earlier than start date", () => {
 assert.match(runValidation({ ...validCampaign, endsAt: validCampaign.startsAt }).error.message, /endsAt/);
 assert.match(runValidation({ ...validCampaign, endsAt: "2026-12-01T00:00:00.000Z" }).error.message, /endsAt/);
});
test("campaign rejects out-of-range intent score, invalid enum and unknown client company IDs", () => {
 assert.match(runValidation({ ...validCampaign, targetCriteria: { minIntentScore: 101 } }).error.message, /minIntentScore/);
 assert.match(runValidation({ ...validCampaign, targetCriteria: { companySizes: ["Gigantic"] } }).error.message, /companySizes/);
 assert.match(runValidation({ ...validCampaign, companyIds: ["507f1f77bcf86cd799439011"] }).error.message, /Unexpected or protected field/);
});
test("campaign rejects invalid status and duplicate criteria values", () => {
 assert.match(runValidation({ ...validCampaign, status: "Sending Emails" }).error.message, /status/);
 assert.match(runValidation({ ...validCampaign, targetCriteria: { companySizes: ["Large", "Large"] } }).error.message, /companySizes/);
});
test("CampaignAccounts has a unique compound campaign/company index", () => {
 assert.ok(CampaignAccount.schema.indexes().some(([keys, options]) => keys.campaign === 1 && keys.company === 1 && options.unique === true));
});
test("Lead attribution is stored separately from client-controlled campaign data", () => {
 const schema = Lead.schema;
 assert.equal(schema.path("campaign").options.ref, "Campaign");
 assert.equal(schema.path("campaignAccount").options.ref, "CampaignAccount");
 assert.equal(schema.path("campaignAttributionType").options.default, null);
});

import { validateAttributionQuery } from "../src/middleware/validateCampaign.js";
import { authorize } from "../src/middleware/authorize.js";
test("campaign attribution options require one valid company ID and reject extra query fields", () => {
 const validReq = { query: { companyId: "507f1f77bcf86cd799439011" } }; let validError = null;
 validateAttributionQuery(validReq, {}, error => { validError = error || null; });
 assert.equal(validError, null); assert.equal(validReq.validatedQuery.companyId, "507f1f77bcf86cd799439011");
 const invalidReq = { query: { companyId: "not-an-id", page: "2" } }; let invalidError = null;
 validateAttributionQuery(invalidReq, {}, error => { invalidError = error || null; });
 assert.ok(invalidError);
});
test("campaign mutation authorization allows Marketing Manager and denies Sales Representative", () => {
 let managerError = null, repError = null;
 authorize("Marketing Manager")({ user: { role: "Marketing Manager" } }, {}, error => { managerError = error || null; });
 authorize("Marketing Manager")({ user: { role: "Sales Representative" } }, {}, error => { repError = error || null; });
 assert.equal(managerError, null); assert.equal(repError.statusCode, 403);
});
test("CampaignAccounts stores whether the matched intent score included simulated signals", () => {
 assert.equal(CampaignAccount.schema.path("includesSimulatedIntentSignals").options.default, false);
});
