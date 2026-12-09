import test from "node:test";
import assert from "node:assert/strict";
import { COMPANY_SIZES, ACCOUNT_STATUSES } from "../src/models/Company.js";

test("company enums contain documented account and size categories", () => {
 assert.deepEqual(COMPANY_SIZES, ["Startup", "Small", "Medium", "Large", "Enterprise"]);
 assert.deepEqual(ACCOUNT_STATUSES, ["Prospect", "Active", "Customer", "Inactive", "Churned"]);
});
