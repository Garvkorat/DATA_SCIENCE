import test from "node:test";
import assert from "node:assert/strict";
import { COMPANY_SIZES, ACCOUNT_STATUSES } from "../src/models/Company.js";
import { validateCompanyBody, validateCompanyQuery } from "../src/middleware/validateCompany.js";
import { buildCompanyListFilter } from "../src/services/companyService.js";

function runMiddleware(middleware, req) {
 let error = null, called = false;
 middleware(req, {}, value => { error = value || null; called = true; });
 return { error, called, req };
}

test("company schema exposes documented company size and account status choices", () => {
 assert.deepEqual(COMPANY_SIZES, ["Startup", "Small", "Medium", "Large", "Enterprise"]);
 assert.deepEqual(ACCOUNT_STATUSES, ["Prospect", "Active", "Customer", "Inactive", "Churned"]);
});

test("company creation accepts known fields and never accepts client intent score", () => {
 const result = runMiddleware(validateCompanyBody, { method: "POST", body: { name: "ABC Jewellery Ltd.", website: "abc.example", employeeCount: 120, companySize: "Medium" } });
 assert.equal(result.called, true);
 assert.equal(result.error, null);
 assert.equal(result.req.validatedBody.name, "ABC Jewellery Ltd.");
 const rejected = runMiddleware(validateCompanyBody, { method: "POST", body: { name: "ABC Jewellery", intentScore: 99 } });
 assert.equal(rejected.error.statusCode, 400);
 assert.match(rejected.error.message, /protected field/);
});

test("company body rejects client ownership and team fields", () => {
 const result = runMiddleware(validateCompanyBody, { method: "POST", body: { name: "ABC Ltd", teamId: "64a000000000000000000001" } });
 assert.equal(result.error.statusCode, 400);
});

test("company query enforces bounded pagination and allowlisted sort fields", () => {
 const invalidLimit = runMiddleware(validateCompanyQuery, { query: { limit: "100000" }, user: { role: "Admin" } });
 assert.equal(invalidLimit.error.statusCode, 400);
 const invalidSort = runMiddleware(validateCompanyQuery, { query: { sortBy: "passwordHash" }, user: { role: "Admin" } });
 assert.equal(invalidSort.error.statusCode, 400);
 const valid = runMiddleware(validateCompanyQuery, { query: { page: "2", limit: "50", sortBy: "intentScore", sortOrder: "desc" }, user: { role: "Admin" } });
 assert.equal(valid.error, null);
 assert.equal(valid.req.validatedQuery.limit, 50);
});

test("intent range is validated and ordered", () => {
 const result = runMiddleware(validateCompanyQuery, { query: { intentMin: "80", intentMax: "20" }, user: { role: "Admin" } });
 assert.equal(result.error.statusCode, 400);
});

test("company search treats user input as literal text, not a regex pattern", () => {
 const filter = buildCompanyListFilter({ role: "Admin", _id: "admin" }, { search: ".*", includeArchived: "false" });
 assert.equal(filter.$or[0].name.test(".*"), true);
 assert.equal(filter.$or[0].name.test("Anything"), false);
});

test("Sales Representative filters are constrained to owned company records", () => {
 const filter = buildCompanyListFilter({ role: "Sales Representative", _id: "rep-1" }, {});
 assert.equal(filter.ownerUser, "rep-1");
 assert.equal(filter.isArchived, false);
});
