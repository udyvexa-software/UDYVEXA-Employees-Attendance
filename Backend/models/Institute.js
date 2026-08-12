// Backend/models/Institute.js
import mongoose from "mongoose";

let Institute;

export function getInstituteModel() {
  if (Institute) return { Institute };

  const conn =
    global.dbConnections?.institute ||
    mongoose.connections.find((c) => c.name === "institutesDataBase") ||
    mongoose;

  const InstituteSchema = new mongoose.Schema({
    title: { type: String, required: true },
    instituteName: { type: String },
    rating: { type: Number },
    reviewsCount: { type: Number },
    successRate: { type: String },
    toppers: { type: String },
    establishmentYear: { type: String },
    nirfRank: { type: String },
    highestPackage: { type: String },
    averagePackage: { type: String },
    type: { type: String },
    location: { type: String },
    description: { type: String },
    mainImageUrl: { type: String },
    logoImageUrl: { type: String },
    membership: { type: String },
    overview: { type: mongoose.Schema.Types.Mixed },
    courses: { type: mongoose.Schema.Types.Mixed },
    modesOfLearning: { type: mongoose.Schema.Types.Mixed },
    faculty: { type: mongoose.Schema.Types.Mixed },
    reviews: { type: mongoose.Schema.Types.Mixed },
    scholarships: { type: mongoose.Schema.Types.Mixed },
    enrolled_success_stories: { type: mongoose.Schema.Types.Mixed },
    videos: { type: mongoose.Schema.Types.Mixed },
    shortVideos: { type: mongoose.Schema.Types.Mixed },
    aspirenext_benefits: [{ type: String }],
    institute_benefits: [{ type: String }],
    avgAnnualFee: { type: Number },
  }, { strict: false });

  Institute = conn.models.Institute || conn.model("Institute", InstituteSchema, "institutes");

  return { Institute };
}
