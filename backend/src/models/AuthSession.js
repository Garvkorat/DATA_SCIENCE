import mongoose from "mongoose";
const authSessionSchema = new mongoose.Schema({
 user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
 sessionIdHash: { type: String, required: true, unique: true },
 expiresAt: { type: Date, required: true, index: { expires: 0 } },
 revokedAt: { type: Date, default: null }
}, { timestamps: true });
export default mongoose.model("AuthSession", authSessionSchema);