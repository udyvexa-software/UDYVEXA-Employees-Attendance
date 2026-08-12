import mongoose from "mongoose";

let Role;

export function getRoleModel() {
  if (Role) return Role;

  const conn =
    global.dbConnections?.adminCore ||
    mongoose.connections.find((c) => c.name === "AdminCore") ||
    mongoose;

  const RoleSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true, trim: true },
    type: {
      type: String,
      enum: ["Manager", "Employee"],
      default: "Employee",
    },
    // The role that this role reports to. 
    // If null/undefined, it reports directly to Supreme (or is top level).
    reportsTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Role",
      default: null,
    },
    createdAt: { type: Date, default: Date.now },
  });

  Role = conn.models.Role || conn.model("Role", RoleSchema);
  return Role;
}
