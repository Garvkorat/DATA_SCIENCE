import test from "node:test";
import assert from "node:assert/strict";
import { buildCompanyScope } from "../src/services/companyService.js";

test("Admin can access all companies", () => assert.deepEqual(buildCompanyScope({ role: "Admin", _id: "a" }), {}));
test("Marketing Manager can read all company accounts", () => assert.deepEqual(buildCompanyScope({ role: "Marketing Manager", _id: "m" }), {}));
test("Sales Manager is restricted to their team", () => assert.deepEqual(buildCompanyScope({ role: "Sales Manager", _id: "m", teamId: "team-1" }), { teamId: "team-1" }));
test("Sales Manager without a team sees no companies", () => assert.deepEqual(buildCompanyScope({ role: "Sales Manager", _id: "m", teamId: null }), { _id: null }));
test("Sales Representative sees only owned companies", () => assert.deepEqual(buildCompanyScope({ role: "Sales Representative", _id: "rep-1" }), { ownerUser: "rep-1" }));
test("Unknown role receives no records", () => assert.deepEqual(buildCompanyScope({ role: "Unknown", _id: "x" }), { _id: null }));
