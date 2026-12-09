import Notification from "../models/Notification.js";
import { emitNotificationToUser } from "../config/socket.js";

export function safeNotificationPayload(notification) {
 return {
  id: String(notification._id || notification.id),
  type: notification.type,
  title: notification.title,
  message: notification.message,
  readAt: notification.readAt || null,
  createdAt: notification.createdAt
 };
}

export async function createNotification({ recipient, actor = null, type, title, message, dedupeKey, company = null, lead = null, task = null, campaign = null, metadata = {} }) {
 if (!recipient || !dedupeKey) return { created: false, skipped: true };
 try {
  const notification = await Notification.create({ recipient, actor, type, title, message, dedupeKey, company, lead, task, campaign, metadata });
  // Persist first. Realtime delivery is best-effort; REST history is authoritative.
  emitNotificationToUser(recipient, notification);
  return { created: true, duplicate: false, notification: safeNotificationPayload(notification) };
 } catch (error) {
  if (error.code === 11000) return { created: false, duplicate: true };
  throw error;
 }
}

export async function createHighIntentNotification({ company, score, transitionAt }) {
 if (!company?.ownerUser || !company?._id || !transitionAt) return { created: false, skipped: true };
 return createNotification({
  recipient: company.ownerUser,
  company: company._id,
  type: "company_high_intent",
  title: "Company reached High Intent",
  message: "A company assigned to your account crossed the verified High Intent threshold.",
  dedupeKey: `company-high-intent:${company._id}:${new Date(transitionAt).getTime()}`,
  metadata: { score, companyId: String(company._id), transitionAt }
 });
}
