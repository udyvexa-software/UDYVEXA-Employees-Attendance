// models/Scholarship.js
import mongoose from "mongoose";

const ScholarshipSchema = new mongoose.Schema({
  formData: {
    name: { type: String, required: true },
    number: { type: String, required: true },
    email: { type: String, required: true },
    education: { type: String, required: true },
    city: { type: String, required: true },
    enquiry: { type: String, required: true },
    submittedAt: { type: Date, default: Date.now },
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

export function getScholarshipModel(dbName) {
  const conn =
    (global.dbConnections?.dreamCollege && (dbName === "DreamCollegeDataBase" || dbName === "dreamcollege")
      ? global.dbConnections.dreamCollege
      : null) ||
    (global.dbConnections?.institute && (dbName === "InstitutesDataBase" || dbName === "institutes")
      ? global.dbConnections.institute
      : null) ||
    mongoose.connections.find(
      (c) => c.name === dbName || c.name?.toLowerCase() === dbName?.toLowerCase(),
    ) ||
    (mongoose.connection.readyState !== 0
      ? mongoose.connection.useDb(dbName, { useCache: true })
      : mongoose);

  const ScholarshipForm =
    conn.models?.ScholarshipForm ||
    conn.model("ScholarshipForm", ScholarshipSchema, "ScholarShipForm");

  return ScholarshipForm;
}
