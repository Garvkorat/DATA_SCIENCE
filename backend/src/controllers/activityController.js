import * as activityService from "../services/activityService.js";

export async function createActivity(req, res, next) {
 try {
  const result = await activityService.recordActivity(req.validatedActivity);
  const activity = result.activity;
  // The public ingestion response deliberately omits company ObjectIds,
  // visitor/session identifiers and idempotency keys.
  res.status(result.duplicate ? 200 : 201).json({
   success: true,
   data: {
    activity: {
     id: String(activity._id),
     eventType: activity.eventType,
     page: activity.page,
     points: activity.points,
     associationType: activity.associationType,
     createdAt: activity.createdAt
    },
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
