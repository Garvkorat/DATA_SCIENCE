import Notification from "../models/Notification.js";
import { emitNotificationToUser } from "../config/socket.js";
export function safeNotificationPayload(notification) {
 return { id:String(notification._id || notification.id), type:notification.type, title:notification.title, message:notification.message, createdAt:notification.createdAt, readAt:notification.readAt || null };
}
export async function createNotification(input) {
 if (!input?.recipient || !input?.type || !input?.dedupeKey) return { created:false, skipped:true };
 try {
  const notification = await Notification.create({
   recipient:input.recipient, actor:input.actor || null, company:input.company || null,
   lead:input.lead || null, task:input.task || null, type:input.type,
   title:input.title, message:input.message, dedupeKey:input.dedupeKey,
   metadata:input.metadata || {}
  });
  emitNotificationToUser(input.recipient, safeNotificationPayload(notification));
  return { created:true, notification:safeNotificationPayload(notification) };
 } catch(error) {
  if(error.code === 11000) return { created:false, duplicate:true };
  throw error;
 }
}
export async function createHighIntentNotification({company,score,transitionAt}) {
 if(!company?.ownerUser || !company?._id || !transitionAt) return {created:false,skipped:true};
 return createNotification({
  recipient:company.ownerUser, company:company._id, type:"company_high_intent",
  title:"Company reached High Intent",
  message:company.name+" crossed the verified high-intent threshold with a verified score of "+score+"/100.",
  dedupeKey:"company-high-intent:"+company._id+":"+new Date(transitionAt).getTime(),
  metadata:{score,companyId:String(company._id),transitionAt}
 });
}
export async function notifyCampaignTargetReached({recipient,campaign,target,actual,eventKey}) {
 return createNotification({
  recipient, type:"campaign_target_reached", title:"Campaign target reached",
  message:campaign.name+" reached its defined target.",
  dedupeKey:"campaign-target:"+campaign._id+":"+eventKey,
  metadata:{campaignId:String(campaign._id),target,actual}
 });
}
