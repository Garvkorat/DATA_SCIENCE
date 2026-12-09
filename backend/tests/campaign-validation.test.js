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
