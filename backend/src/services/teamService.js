import mongoose from "mongoose";
import Team from "../models/Team.js";
import User from "../models/User.js";
import { httpError } from "../utils/httpError.js";

const idOf = value => String(value?._id || value);
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function canBelongToTeam(role) {
  return ["Sales Manager", "Sales Representative"].includes(role);
}

export async function listTeams() {
  const [teams, counts] = await Promise.all([
    Team.find().sort({ name: 1 }).lean(),
    User.aggregate([
      { $match: { isActive: true, teamId: { $ne: null } } },
      { $group: { _id: "$teamId", count: { $sum: 1 } } }
    ])
  ]);
  const countByTeam = new Map(counts.map(item => [String(item._id), item.count]));
  return teams.map(team => ({ ...team, activeMemberCount: countByTeam.get(String(team._id)) || 0 }));
}

export async function createTeam(input, actorId) {
  const name = input.name.trim();
  const duplicate = await Team.exists({ name: new RegExp("^" + escapeRegex(name) + "$", "i") });
  if (duplicate) throw httpError(409, "A team with this name already exists.");
  return Team.create({
    name,
    description: input.description?.trim() || "",
    createdBy: actorId,
    updatedBy: actorId
  });
}

export async function updateTeam(teamId, input, actorId) {
  if (!mongoose.isValidObjectId(teamId)) throw httpError(400, "Invalid team ID.");
  const team = await Team.findById(teamId);
  if (!team) throw httpError(404, "Team not found.");
  if (input.name !== undefined) {
    const name = input.name.trim();
    const duplicate = await Team.exists({ _id: { $ne: team._id }, name: new RegExp("^" + escapeRegex(name) + "$", "i") });
    if (duplicate) throw httpError(409, "A team with this name already exists.");
    team.name = name;
  }
  if (input.description !== undefined) team.description = input.description.trim();
  if (input.isActive === false && team.isActive) {
    const activeMembers = await User.countDocuments({ teamId: team._id, isActive: true });
    if (activeMembers) throw httpError(409, "Move or deactivate all active team members before deactivating this team.");
  }
  if (input.isActive !== undefined) team.isActive = input.isActive;
  team.updatedBy = actorId;
  await team.save();
  return team;
}

export async function assignTeamMember(teamId, userId, actorId) {
  if (!mongoose.isValidObjectId(teamId) || !mongoose.isValidObjectId(userId)) {
    throw httpError(400, "Invalid team or user ID.");
  }
  const [team, user] = await Promise.all([
    Team.findOne({ _id: teamId, isActive: true }),
    User.findById(userId)
  ]);
  if (!team) throw httpError(404, "Active team not found.");
  if (!user || !user.isActive) throw httpError(404, "Active user not found.");
  if (!canBelongToTeam(user.role)) throw httpError(400, "Only Sales Managers and Sales Representatives can belong to a team.");
  user.teamId = team._id;
  await user.save();
  return { id: String(user._id), name: user.name, email: user.email, role: user.role, teamId: String(team._id) };
}

export async function removeTeamMember(teamId, userId) {
  if (!mongoose.isValidObjectId(teamId) || !mongoose.isValidObjectId(userId)) {
    throw httpError(400, "Invalid team or user ID.");
  }
  const user = await User.findOne({ _id: userId, teamId });
  if (!user) throw httpError(404, "Team member not found.");
  user.teamId = null;
  await user.save();
  return { id: String(user._id), teamId: null };
}
