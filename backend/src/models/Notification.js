import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
 recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
 company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", default: null, index: true },
 type: { type: String, enum: ["company_high_intent"], required: true },
 title: { type: String, required: true, trim: true, maxlength: 160 },
 message: { type: String, required: true, trim: true, maxlength: 500 },
 dedupeKey: { type: String, required: true, unique: true, maxlength: 180 },
 metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
 readAt: { type: Date, default: null }
}, { timestamps: true });

notificationSchema.index({ recipient: 1, createdAt: -1 });

export default mongoose.model("Notification", notificationSchema);
