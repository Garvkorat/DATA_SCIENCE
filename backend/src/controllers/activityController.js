import * as activityService from "../services/activityService.js";

export async function createActivity(req, res, next) {
 try {
  const result = await activityService.recordActivity(req.validatedActivity);
  res.status(result.duplicate ? 200 : 201).json({
   success: true,
   data: {
    activity: result.activity,
    duplicate: result.duplicate,
    repeatedVisitRecorded: result.repeatedVisitRecorded
   },
   message: result.duplicate ? "Duplicate event ignored." : "Website activity recorded."
  });
 } catch (error) { next(error); }
}

export async function listActivities(req, res, next) {
 try { res.json({ success: true, data: await activityService.listActivities(req.user, req.validatedQuery) }); }
 catch (error) { next(error); }
}
