import * as service from "../services/teamService.js";
import { httpError } from "../utils/httpError.js";

const allowed = (body, keys) => body && Object.keys(body).every(key => keys.includes(key));

export async function list(_req, res, next) {
  try { res.json({ success: true, data: { teams: await service.listTeams() } }); }
  catch (error) { next(error); }
}

export async function create(req, res, next) {
  try {
    const body = req.body || {};
    if (!allowed(body, ["name", "description"]) || typeof body.name !== "string" ||
        body.name.trim().length < 2 || body.name.trim().length > 80 ||
        (body.description !== undefined && (typeof body.description !== "string" || body.description.length > 500))) {
      throw httpError(400, "Provide a team name (2–80 characters) and an optional description (up to 500 characters).");
    }
    const team = await service.createTeam(body, req.user._id);
    res.status(201).json({ success: true, data: { team }, message: "Team created." });
  } catch (error) { next(error); }
}

export async function update(req, res, next) {
  try {
    const body = req.body || {};
    if (!allowed(body, ["name", "description", "isActive"]) || !Object.keys(body).length ||
        (body.name !== undefined && (typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 80)) ||
        (body.description !== undefined && (typeof body.description !== "string" || body.description.length > 500)) ||
        (body.isActive !== undefined && typeof body.isActive !== "boolean")) {
      throw httpError(400, "Provide only a valid team name, description, and/or active status.");
    }
    const team = await service.updateTeam(req.params.teamId, body, req.user._id);
    res.json({ success: true, data: { team }, message: "Team updated." });
  } catch (error) { next(error); }
}

export async function assign(req, res, next) {
  try {
    const user = await service.assignTeamMember(req.params.teamId, req.params.userId, req.user._id);
    res.json({ success: true, data: { user }, message: "Team member assigned." });
  } catch (error) { next(error); }
}

export async function remove(req, res, next) {
  try {
    const user = await service.removeTeamMember(req.params.teamId, req.params.userId);
    res.json({ success: true, data: { user }, message: "Team member removed." });
  } catch (error) { next(error); }
}
