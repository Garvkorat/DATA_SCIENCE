import mongoose from "mongoose";
import Activity from "../models/Activity.js";
import Company from "../models/Company.js";
import { httpError } from "../utils/httpError.js";
import { calculateIntentScore, isVerifiedHighIntentTransition } from "../utils/intentScoring.js";
import { createHighIntentNotification } from "./notificationService.js";
import { buildCompanyScope } from "./companyService.js";

const MAX_CAS_ATTEMPTS = 5;

export async function recalculateCompanyIntentScore(companyId) {
 if (!mongoose.isValidObjectId(companyId)) throw httpError(400, "Invalid company ID.");

 for (let attempt = 0; attempt < MAX_CAS_ATTEMPTS; attempt += 1) {
  const company = await Company.findById(companyId);
  if (!company) throw httpError(404, "Company not found.");

  const groupedActivities = await Activity.aggregate([
   { $match: { company: company._id } },
   { $group: {
    _id: { eventType: "$eventType", associationType: "$associationType" },
    count: { $sum: 1 }
   } }
  ]);
  const calculated = calculateIntentScore(groupedActivities);
  const previousVerifiedScore = company.intentScoreBreakdown?.verifiedScore || 0;
  const nextVerifiedScore = calculated.breakdown.verifiedScore;
  const crossedVerifiedHighIntent = isVerifiedHighIntentTransition(previousVerifiedScore, nextVerifiedScore);
  const calculatedAt = new Date();
  const highIntentSince = nextVerifiedScore < 70
   ? null
   : (company.intentHighIntentSince || (crossedVerifiedHighIntent ? calculatedAt : null));

  const update = await Company.updateOne(
   { _id: company._id, __v: company.__v ?? 0 },
   {
    $set: {
     intentScore: calculated.score,
     intentCategory: calculated.category,
     intentScoreBreakdown: { ...calculated.breakdown, calculatedAt },
     intentHighIntentSince: highIntentSince
    },
    $inc: { __v: 1 }
   }
  );

  if (update.modifiedCount !== 1) continue;

  // Retry-safe notification creation: the stable transition timestamp is
  // retained while verified score stays high; the unique key prevents repeats.
  let notification = { created: false, skipped: true };
  if (highIntentSince) {
   notification = await createHighIntentNotification({
    company,
    score: nextVerifiedScore,
    transitionAt: highIntentSince
   });
  }

  return {
   companyId: String(company._id),
   score: calculated.score,
   category: calculated.category,
   breakdown: { ...calculated.breakdown, calculatedAt },
   notification
  };
 }
 throw httpError(409, "The company score changed concurrently. Please retry the calculation.");
}

export async function recalculateIntentForUser(user, companyId) {
 if (!mongoose.isValidObjectId(companyId)) throw httpError(400, "Invalid company ID.");
 const scope = buildCompanyScope(user);
 if (user.role === "Sales Representative") scope.isArchived = false;
 const company = await Company.findOne({ _id: companyId, ...scope }).select("_id");
 if (!company) throw httpError(404, "Company not found.");
 return recalculateCompanyIntentScore(company._id);
}
