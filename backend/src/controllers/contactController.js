import * as service from "../services/contactService.js";
export async function list(req,res,next){try{res.json({success:true,data:await service.list(req.user,req.validatedQuery)});}catch(e){next(e);}}
export async function create(req,res,next){try{res.status(201).json({success:true,data:{contact:await service.create(req.user,req.validatedBody)},message:"Contact created successfully."});}catch(e){next(e);}}
export async function get(req,res,next){try{res.json({success:true,data:{contact:await service.get(req.user,req.params.contactId)}});}catch(e){next(e);}}
export async function update(req,res,next){try{res.json({success:true,data:{contact:await service.update(req.user,req.params.contactId,req.validatedBody)},message:"Contact updated successfully."});}catch(e){next(e);}}
export async function archive(req,res,next){try{res.json({success:true,data:{contact:await service.archive(req.user,req.params.contactId)},message:"Contact archived successfully."});}catch(e){next(e);}}
