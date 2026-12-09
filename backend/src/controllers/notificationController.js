import * as service from "../services/notificationServiceApi.js";
export async function list(req,res,next){try{res.json({success:true,data:await service.listNotifications(req.user,req.validatedQuery)});}catch(e){next(e);}}
export async function unreadCount(req,res,next){try{res.json({success:true,data:{unreadCount:await service.getUnreadCount(req.user)}});}catch(e){next(e);}}
export async function markRead(req,res,next){try{res.json({success:true,data:{notification:await service.markNotificationRead(req.user,req.params.notificationId)}});}catch(e){next(e);}}
export async function markAllRead(req,res,next){try{const result=await service.markAllNotificationsRead(req.user);res.json({success:true,data:result});}catch(e){next(e);}}
