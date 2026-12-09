import mongoose from "mongoose";

const contactSchema = new mongoose.Schema({
 firstName: { type: String, required: true, trim: true, minlength: 1, maxlength: 80 },
 lastName: { type: String, trim: true, maxlength: 80, default: "" },
 email: { type: String, trim: true, lowercase: true, maxlength: 254, default: "" },
 phone: { type: String, trim: true, maxlength: 30, default: "" },
 jobTitle: { type: String, trim: true, maxlength: 100, default: "" },
 department: { type: String, trim: true, maxlength: 80, default: "" },
 company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
 ownerUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
 teamId: { type: mongoose.Schema.Types.ObjectId, ref: "Team", default: null, index: true },
 notes: { type: String, trim: true, maxlength: 2000, default: "" },
 isArchived: { type: Boolean, default: false, index: true },
 createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
 updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });
contactSchema.index({ company: 1, isArchived: 1, lastName: 1, firstName: 1 });
contactSchema.index({ teamId: 1, isArchived: 1, updatedAt: -1 });
contactSchema.index({ ownerUser: 1, isArchived: 1, updatedAt: -1 });
export default mongoose.model("Contact", contactSchema);
