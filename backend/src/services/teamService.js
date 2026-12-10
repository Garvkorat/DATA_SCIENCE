import mongoose from "mongoose";
import Team from "../models/Team.js";
import User from "../models/User.js";
import Company from "../models/Company.js";
import Contact from "../models/Contact.js";
import Lead from "../models/Lead.js";
import Task from "../models/Task.js";
import { httpError } from "../utils/httpError.js";

const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function canBelongToTeam(role) {
  return ["Sales Manager", "Sales Representative"].includes(role);
}

export async function listTeams() {
  const [teams, counts] = await Promise.all([
    Team.find().sort({ name: 1 }).lean(),
    User.aggregate([
      { $match: { isActive: true, role: { $in: ["Sales Manager", "Sales Representative"] }, teamId: { $ne: null } } },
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
    const activeMembers = await User.countDocuments({ teamId: team._id, isActive: true, role: { $in: ["Sales Manager", "Sales Representative"] } });
    if (activeMembers) throw httpError(409, "Move or deactivate all active team members before deactivating this team.");
  }
  if (input.isActive !== undefined) team.isActive = input.isActive;
  team.updatedBy = actorId;
  await team.save();
  return team;
}

async function syncUserTeamMembership(userId, teamId, expectedCurrentTeamId = undefined) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const user = await User.findById(userId).session(session);
      if (!user || !user.isActive) throw httpError(404, "Active user not found.");
      if (!canBelongToTeam(user.role)) throw httpError(400, "Only Sales Managers and Sales Representatives can belong to a team.");
      if (expectedCurrentTeamId !== undefined && String(user.teamId || "") !== String(expectedCurrentTeamId)) {
        throw httpError(409, "The user's team changed. Refresh the page and try again.");
      }
      let team = null;
      if (teamId) {
        if (!mongoose.isValidObjectId(teamId)) throw httpError(400, "Invalid team ID.");
        team = await Team.findOne({ _id: teamId, isActive: true }).session(session);
        if (!team) throw httpError(404, "Active team not found.");
      }
      user.teamId = team?._id || null;
      await user.save({ session });

      const nextTeamId = team?._id || null;
      // Keep all sales records in the same team scope as their owner/assignee.
      await Company.updateMany({ ownerUser: user._id }, { $set: { teamId: nextTeamId } }, { session });
      await Contact.updateMany({ ownerUser: user._id }, { $set: { teamId: nextTeamId } }, { session });
      await Lead.updateMany({ assignedTo: user._id }, { $set: { teamId: nextTeamId } }, { session });
      await Task.updateMany({ assignedTo: user._id }, { $set: { teamId: nextTeamId } }, { session });

      result = {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        teamId: team ? String(team._id) : null
      };
    });
  } finally {
    await session.endSession();
  }
  return result;
}

export async function assignTeamMember(teamId, userId) {
  if (!mongoose.isValidObjectId(teamId) || !mongoose.isValidObjectId(userId)) {
    throw httpError(400, "Invalid team or user ID.");
  }
  return syncUserTeamMembership(userId, teamId);
}

export async function removeTeamMember(teamId, userId) {
  if (!mongoose.isValidObjectId(teamId) || !mongoose.isValidObjectId(userId)) {
    throw httpError(400, "Invalid team or user ID.");
  }
  return syncUserTeamMembership(userId, null, teamId);
}
