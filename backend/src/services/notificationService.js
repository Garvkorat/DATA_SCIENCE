import Notification from "../models/Notification.js";

export async function createHighIntentNotification({ company, score, transitionAt }) {
 if (!company?.ownerUser || !company?._id || !transitionAt) return { created: false, skipped: true };
 const dedupeKey = `company-high-intent:${company._id}:${new Date(transitionAt).getTime()}`;
 try {
  await Notification.create({
   recipient: company.ownerUser,
   company: company._id,
   type: "company_high_intent",
   title: "Company reached High Intent",
   message: `${company.name} crossed the verified high-intent threshold with a verified score of ${score}/100.`,
   dedupeKey,
   metadata: { score, companyId: String(company._id), transitionAt }
  });
  return { created: true, skipped: false };
 } catch (error) {
  if (error.code === 11000) return { created: false, skipped: false, duplicate: true };
  throw error;
 }
}
