// models/Form.js
import mongoose from "mongoose";

const FormSchema = new mongoose.Schema({
  formData: {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    qualification: { type: String, required: true },
    institute: { type: String, required: true },
    course: { type: String, required: true },
    submittedAt: { type: Date, default: Date.now },
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

export function getFormModels(dbName) {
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

  const EliteForm =
    conn.models?.EliteForm || conn.model("EliteForm", FormSchema, "EliteForm");
  const PremiumForm =
    conn.models?.PremiumForm ||
    conn.model("PremiumForm", FormSchema, "PremiumForm");
  const ProForm =
    conn.models?.ProForm || conn.model("ProForm", FormSchema, "ProForm");

  return { EliteForm, PremiumForm, ProForm };
}
