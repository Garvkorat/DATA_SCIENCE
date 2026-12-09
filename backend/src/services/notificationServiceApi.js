import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import { httpError } from "../utils/httpError.js";
import { safeNotificationPayload } from "./notificationService.js";
const scope = user => ({ recipient: user._id });
export async function listNotifications(user, query) {
 const filter = { ...scope(user) };
 if (query.unreadOnly) filter.readAt = null;
 const [items,total,unreadCount] = await Promise.all([
  Notification.find(filter).select("type title message readAt createdAt").sort({createdAt:-1,_id:-1}).skip((query.page-1)*query.limit).limit(query.limit).lean(),
  Notification.countDocuments(filter),
  Notification.countDocuments({recipient:user._id,readAt:null})
 ]);
 return { notifications: items.map(item=>safeNotificationPayload(item)), pagination:{page:query.page,limit:query.limit,total,totalPages:Math.ceil(total/query.limit)}, unreadCount };
}
export async function getUnreadCount(user) { return Notification.countDocuments({recipient:user._id,readAt:null}); }
export async function markNotificationRead(user, id) {
 if(!mongoose.isValidObjectId(id))throw httpError(400,"Invalid notification ID.");
 const item=await Notification.findOneAndUpdate({_id:id,recipient:user._id,readAt:null},{$set:{readAt:new Date()}},{new:true}).select("type title message readAt createdAt").lean();
 if(item)return safeNotificationPayload(item);
 const existing=await Notification.exists({_id:id,recipient:user._id});
 if(!existing)throw httpError(404,"Notification not found.");
 const already=await Notification.findOne({_id:id,recipient:user._id}).select("type title message readAt createdAt").lean();
 return safeNotificationPayload(already);
}
export async function markAllNotificationsRead(user) {
 const result=await Notification.updateMany({recipient:user._id,readAt:null},{$set:{readAt:new Date()}});
 return {modifiedCount:result.modifiedCount,unreadCount:0};
}
