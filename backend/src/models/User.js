import mongoose from "mongoose";
import bcrypt from "bcrypt";
export const ROLES = ["Admin", "Sales Manager", "Sales Representative", "Marketing Manager"];
const userSchema = new mongoose.Schema({
 name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
 email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254, index: true },
 passwordHash: { type: String, required: true, select: false },
 role: { type: String, enum: ROLES, default: "Sales Representative", required: true },
 isActive: { type: Boolean, default: true, index: true },
 teamId: { type: mongoose.Schema.Types.ObjectId, ref: "Team", default: null }
}, { timestamps: true, toJSON: { transform(_doc, ret) { delete ret.passwordHash; delete ret.__v; return ret; } } });
userSchema.methods.comparePassword = function (password) { return bcrypt.compare(password, this.passwordHash); };
userSchema.statics.hashPassword = password => bcrypt.hash(password, 12);
export default mongoose.model("User", userSchema);