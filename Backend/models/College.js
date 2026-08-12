// Backend/models/College.js
import mongoose from "mongoose";

let College;

export function getCollegeModel() {
  if (College) return { College };

  const conn =
    global.dbConnections?.dreamCollege ||
    mongoose.connections.find((c) => c.name === "DreamCollegeDataBase") ||
    mongoose;

  const CollegeSchema = new mongoose.Schema({
    title: { type: String, required: true },
    rating: { type: Number },
    reviewsCount: { type: Number },
    nirfRank: { type: String },
    type: { type: String },
    location: { type: String },
    total_fee: { type: String },
    certificate_grade: { type: String },
    fields: [{ type: String }],
    aspire_benefits: [{ type: String }],
    avg_package: { type: String },
    highest_package: { type: String },
    plan: { type: String },
    description: { type: String },
    mainImageUrl: { type: String },
    overviewDescription: { type: mongoose.Schema.Types.Mixed },
    coursesAndFees: { type: mongoose.Schema.Types.Mixed },
    facultyList: { type: mongoose.Schema.Types.Mixed },
    admissionDetails: { type: mongoose.Schema.Types.Mixed },
    hostelDetails: { type: mongoose.Schema.Types.Mixed },
    placements: { type: mongoose.Schema.Types.Mixed },
    reviews: { type: mongoose.Schema.Types.Mixed },
    shorts: { type: mongoose.Schema.Types.Mixed },
    videoReviews: { type: mongoose.Schema.Types.Mixed },
  }, { strict: false });

  College = conn.models.College || conn.model("College", CollegeSchema, "colleges");

  return { College };
}
