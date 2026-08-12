// models/Recruitment.js
import mongoose from 'mongoose';

let Recruitment;

export function getRecruitmentModel() {
  if (Recruitment) return Recruitment;

  const conn =
    global.dbConnections?.adminCore ||
    mongoose.connections.find((c) => c.name === 'AdminCore') ||
    mongoose;

  const RecruitmentSchema = new mongoose.Schema({
    fullName: { type: String, required: true, trim: true },
    dob: { type: String, required: true },
    gender: { type: String, required: true },
    mobile: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    position: { type: String, required: true },
    availability: { type: String, required: true },
    experience: { type: String, required: true },
    resumeName: { type: String, required: true },
    resumeData: { type: [String], required: true }, // Array of strings for chunks
    status: {
      type: String,
      enum: ["Pending", "Accepted", "Rejected", "Placed"],
      default: "Pending",
    },
    isNew: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
  }, { suppressReservedKeysWarning: true });

  Recruitment = conn.models.Recruitment || conn.model('Recruitment', RecruitmentSchema);

  return Recruitment;
}