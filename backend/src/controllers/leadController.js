import * as service from "../services/leadService.js";
export async function list(req,res,next){try{res.json({success:true,data:await service.list(req.user,req.validatedQuery)});}catch(e){next(e);}}
export async function create(req,res,next){try{res.status(201).json({success:true,data:{lead:await service.create(req.user,req.validatedBody)},message:"Lead created successfully."});}catch(e){next(e);}}
export async function get(req,res,next){try{res.json({success:true,data:{lead:await service.get(req.user,req.params.leadId)}});}catch(e){next(e);}}
export async function update(req,res,next){try{res.json({success:true,data:{lead:await service.update(req.user,req.params.leadId,req.validatedBody)},message:"Lead updated successfully."});}catch(e){next(e);}}
export async function assign(req,res,next){try{res.json({success:true,data:{lead:await service.assign(req.user,req.params.leadId,req.validatedBody.assignedToId)},message:"Lead reassigned successfully."});}catch(e){next(e);}}
export async function status(req,res,next){try{res.json({success:true,data:{lead:await service.changeStatus(req.user,req.params.leadId,req.validatedBody.status,req.validatedBody.note)},message:"Lead stage updated successfully."});}catch(e){next(e);}}
export async function addInteraction(req,res,next){try{res.status(201).json({success:true,data:{interaction:await service.addInteraction(req.user,req.params.leadId,req.validatedBody)},message:"Interaction recorded successfully."});}catch(e){next(e);}}
export async function interactions(req,res,next){try{res.json({success:true,data:await service.listInteractions(req.user,req.params.leadId,req.validatedQuery)});}catch(e){next(e);}}
export async function archive(req,res,next){try{const lead=await service.changeStatus(req.user,req.params.leadId,"Lost","Lead archived");lead.isArchived=true;await lead.save();res.json({success:true,data:{lead},message:"Lead archived."});}catch(e){next(e);}}
