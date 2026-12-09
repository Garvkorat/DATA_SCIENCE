import mongoose from "mongoose";

export const COMPANY_SIZES = ["Startup", "Small", "Medium", "Large", "Enterprise"];
export const ACCOUNT_STATUSES = ["Prospect", "Active", "Customer", "Inactive", "Churned"];

const intentBreakdownSchema = new mongoose.Schema({
 activityCounts: { type: mongoose.Schema.Types.Mixed, default: {} },
 activityPoints: { type: mongoose.Schema.Types.Mixed, default: {} },
 totalActivities: { type: Number, min: 0, default: 0 },
 uncappedScore: { type: Number, min: 0, default: 0 },
 cappedScore: { type: Number, min: 0, max: 100, default: 0 },
 verifiedActivityCount: { type: Number, min: 0, default: 0 },
 verifiedScore: { type: Number, min: 0, max: 100, default: 0 },
 simulatedActivityCount: { type: Number, min: 0, default: 0 },
 calculatedAt: { type: Date, default: null }
}, { _id: false });

const companySchema = new mongoose.Schema({
 name: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
 website: { type: String, trim: true, maxlength: 253, default: "" },
 industry: { type: String, trim: true, maxlength: 80, default: "" },
 location: { type: String, trim: true, maxlength: 120, default: "" },
 employeeCount: { type: Number, min: 0, max: 100000000, validate: value => value == null || Number.isInteger(value), default: null },
 annualRevenue: { type: Number, min: 0, max: Number.MAX_SAFE_INTEGER, default: null },
 companySize: { type: String, enum: COMPANY_SIZES, default: "Startup" },
 accountStatus: { type: String, enum: ACCOUNT_STATUSES, default: "Prospect", index: true },
 // Updated only by trusted backend intent-scoring logic, never by company CRUD requests.
 intentScore: { type: Number, min: 0, max: 100, default: 0, required: true },
 intentCategory: { type: String, enum: ["Low Intent", "Medium Intent", "High Intent"], default: "Low Intent", required: true },
 intentScoreBreakdown: { type: intentBreakdownSchema, default: () => ({}) },
 // Set only for a verified score crossing; reset if verified score falls below 70.
 intentHighIntentSince: { type: Date, default: null },
 ownerUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
 teamId: { type: mongoose.Schema.Types.ObjectId, ref: "Team", default: null, index: true },
 createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
 updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
 isArchived: { type: Boolean, default: false, index: true },
 archivedAt: { type: Date, default: null },
 archivedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true });

companySchema.index({ teamId: 1, isArchived: 1, updatedAt: -1 });
companySchema.index({ ownerUser: 1, isArchived: 1, updatedAt: -1 });
companySchema.index({ industry: 1, companySize: 1, accountStatus: 1 });
companySchema.index({ intentScore: 1, isArchived: 1 });

export default mongoose.model("Company", companySchema);
