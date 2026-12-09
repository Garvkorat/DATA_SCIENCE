import { ACTIVITY_POINTS } from "./activityRules.js";

export const INTENT_THRESHOLDS = Object.freeze({
 LOW_MAX: 39,
 MEDIUM_MIN: 40,
 MEDIUM_MAX: 69,
 HIGH_MIN: 70,
 MAX_SCORE: 100
});

export function classifyIntentScore(score) {
 if (!Number.isInteger(score) || score < 0 || score > INTENT_THRESHOLDS.MAX_SCORE) {
  throw new TypeError("Intent score must be an integer between 0 and 100.");
 }
 if (score <= INTENT_THRESHOLDS.LOW_MAX) return "Low Intent";
 if (score <= INTENT_THRESHOLDS.MEDIUM_MAX) return "Medium Intent";
 return "High Intent";
}

export function calculateIntentScore(groupedActivities = []) {
 const activityCounts = Object.fromEntries(Object.keys(ACTIVITY_POINTS).map(type => [type, 0]));
 const activityPoints = Object.fromEntries(Object.keys(ACTIVITY_POINTS).map(type => [type, 0]));
 let verifiedActivityCount = 0;
 let verifiedUncappedScore = 0;
 let simulatedActivityCount = 0;
 let totalActivities = 0;
 let uncappedScore = 0;

 for (const group of groupedActivities) {
  const eventType = group.eventType ?? group._id?.eventType ?? group._id;
  const associationType = group.associationType ?? group._id?.associationType ?? "simulated";
  const count = group.count ?? group.total ?? 0;
  if (!Object.hasOwn(ACTIVITY_POINTS, eventType)) throw new TypeError(`Unsupported stored activity event: ${eventType}`);
  if (!Number.isSafeInteger(count) || count < 0) throw new TypeError("Activity counts must be non-negative safe integers.");

  activityCounts[eventType] += count;
  activityPoints[eventType] += count * ACTIVITY_POINTS[eventType];
  const points = count * ACTIVITY_POINTS[eventType];
  totalActivities += count;
  uncappedScore += points;
  if (associationType === "verified") {
   verifiedActivityCount += count;
   verifiedUncappedScore += points;
  } else if (associationType === "simulated") {
   simulatedActivityCount += count;
  }
 }

 const score = Math.min(uncappedScore, INTENT_THRESHOLDS.MAX_SCORE);
 const verifiedScore = Math.min(verifiedUncappedScore, INTENT_THRESHOLDS.MAX_SCORE);
 return {
  score,
  category: classifyIntentScore(score),
  breakdown: {
   activityCounts,
   activityPoints,
   totalActivities,
   uncappedScore,
   cappedScore: score,
   verifiedActivityCount,
   verifiedScore,
   simulatedActivityCount
  }
 };
}

export function isVerifiedHighIntentTransition(previousVerifiedScore, nextVerifiedScore) {
 return previousVerifiedScore < INTENT_THRESHOLDS.HIGH_MIN
  && nextVerifiedScore >= INTENT_THRESHOLDS.HIGH_MIN;
}
