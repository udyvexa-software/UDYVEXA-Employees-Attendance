// models/Collaboration.js
import mongoose from "mongoose";

let Collaboration;

export function getCollaborationModel() {
  if (Collaboration) return Collaboration;

  const conn =
    global.dbConnections?.adminCore ||
    mongoose.connections.find((c) => c.name === "AdminCore") ||
    mongoose;

  const CollaborationSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    address: { type: String, trim: true },
    designation: { type: String, trim: true },
    collaborationType: { type: String, trim: true },
    yearEstablished: { type: String, trim: true },
    website: { type: String, trim: true },
    isNew: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
  }, { suppressReservedKeysWarning: true });

  Collaboration = conn.models.Collaboration || conn.model("Collaboration", CollaborationSchema);

  return Collaboration;
}