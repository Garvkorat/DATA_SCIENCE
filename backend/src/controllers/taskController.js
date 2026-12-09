import * as service from "../services/taskService.js";
export async function list(req,res,next){try{res.json({success:true,data:await service.listTasks(req.user,req.validatedQuery)});}catch(e){next(e);}}
export async function assignees(req,res,next){try{res.json({success:true,data:{users:await service.listAssignableUsers(req.user)}});}catch(e){next(e);}}
export async function create(req,res,next){try{res.status(201).json({success:true,data:{task:await service.createTask(req.user,req.validatedBody)},message:"Task created successfully."});}catch(e){next(e);}}
export async function get(req,res,next){try{res.json({success:true,data:{task:await service.getTask(req.user,req.params.taskId)}});}catch(e){next(e);}}
export async function update(req,res,next){try{res.json({success:true,data:{task:await service.updateTask(req.user,req.params.taskId,req.validatedBody)},message:"Task updated successfully."});}catch(e){next(e);}}
export async function status(req,res,next){try{res.json({success:true,data:{task:await service.changeTaskStatus(req.user,req.params.taskId,req.validatedBody.status)},message:"Task status updated."});}catch(e){next(e);}}
export async function archive(req,res,next){try{res.json({success:true,data:await service.archiveTask(req.user,req.params.taskId),message:"Task archived."});}catch(e){next(e);}}
