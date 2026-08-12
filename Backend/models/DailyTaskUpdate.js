import mongoose from "mongoose";

let DailyTaskUpdate;

const dailyTaskUpdateSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    assignedBy: {
      type: String,
      required: true,
    },
    taskDetails: {
      type: String,
      required: true,
    },
    comments: {
      type: String,
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
  },
  { timestamps: true }
);

dailyTaskUpdateSchema.index({ adminId: 1, date: -1 });
dailyTaskUpdateSchema.index({ date: -1 });
dailyTaskUpdateSchema.index({ createdBy: 1 });

export const getDailyTaskUpdateModel = () => {
  if (!DailyTaskUpdate) {
    const { adminCore } = global.dbConnections;
    DailyTaskUpdate = adminCore.model("DailyTaskUpdate", dailyTaskUpdateSchema);
  }
  return DailyTaskUpdate;
};
