// /models/Token.js
import mongoose from "mongoose";

const TokenSchema = new mongoose.Schema({
  token: { type: String, required: true, unique: true },
  admin: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", required: true },
  expiresAt: { type: Date, required: true },
});

// TTL index for auto-expiry cleanup
TokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Token =
  mongoose.models.Token || mongoose.model("Token", TokenSchema);
