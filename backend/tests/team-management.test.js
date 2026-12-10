process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/marketpulse-test";
process.env.JWT_SECRET ||= "test_only_secret_value_which_is_long_enough_123456789";
process.env.CLIENT_ORIGIN ||= "http://localhost:5173";
import test from "node:test";
import assert from "node:assert/strict";
const { default: Team } = await import("../src/models/Team.js");
const { default: User, ROLES } = await import("../src/models/User.js");
const { canBelongToTeam } = await import("../src/services/teamService.js");

test("Team schema requires a unique name and records lifecycle metadata", () => {
  assert.equal(Team.schema.path("name").isRequired, true);
  assert.equal(Team.schema.path("isActive").options.default, true);
  assert.equal(Team.schema.path("createdBy").options.ref, "User");
  assert.ok(Team.schema.indexes().some(([keys, options]) => keys.name === 1 && options.unique));
});

test("only sales managers and sales representatives can be assigned to teams", () => {
  assert.equal(canBelongToTeam("Sales Manager"), true);
  assert.equal(canBelongToTeam("Sales Representative"), true);
  assert.equal(canBelongToTeam("Admin"), false);
  assert.equal(canBelongToTeam("Marketing Manager"), false);
  assert.deepEqual(ROLES, ["Admin", "Sales Manager", "Sales Representative", "Marketing Manager"]);
  assert.equal(User.schema.path("teamId").options.ref, "Team");
});

test("team membership is an optional ObjectId reference on users", () => {
  assert.equal(User.schema.path("teamId").options.default, null);
  assert.equal(User.schema.path("teamId").options.ref, "Team");
});
