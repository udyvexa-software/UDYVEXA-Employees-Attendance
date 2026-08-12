import mongoose from "mongoose";
import { getAdminModels } from "./Admin.js";

const requestSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "requests.requestedByModel",
    },
    requestedByModel: {
      type: String,
      required: true,
      enum: ["Admin", "SupremeAdmin"],
      default: "Admin",
    },
    read: {
      type: Boolean,
      default: false,
    },
    readBySupreme: {
      type: Boolean,
      default: false,
    },
    readByNormal: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },

    dueDate: {
      type: Date,
      required: true,
    },
    priority: {
      type: String,
      enum: ["High", "Medium", "Low"],
      default: "Low",
    },
    status: {
      type: String,
      enum: ["Pending", "In Progress", "Completed"],
      default: "Pending",
    },
    isNew: {
      type: Boolean,
      default: true,
    },
    requests: [requestSchema],
  },
  { timestamps: true, suppressReservedKeysWarning: true }
);

taskSchema.index({ assignedTo: 1, isNew: 1 });
taskSchema.index({ assignedBy: 1 });
taskSchema.index({ status: 1 });
taskSchema.index({ createdAt: -1 });

export const getTaskModel = () => {
  const conn =
    global.dbConnections?.adminCore ||
    mongoose.connections.find((c) => c.name === "AdminCore") ||
    mongoose;

  // Guarantee referenced models (Admin, SupremeAdmin) are compiled on connection for populate()
  getAdminModels();

  return conn.models.Task || conn.model("Task", taskSchema);
};
