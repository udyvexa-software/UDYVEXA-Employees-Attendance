import mongoose from 'mongoose';

let Leave;

export function getLeaveModel() {
  const conn =
    global.dbConnections?.adminCore ||
    mongoose.connections.find((c) => c.name === "AdminCore") ||
    mongoose;

  if (conn.models.Leave) {
    return conn.models.Leave;
  }

  const leaveSchema = new mongoose.Schema({
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: true,
    },
    leaveType: {
      type: String,
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    reason: {
      type: String,
      required: true,
    },
    comment: {
      type: String,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    documentUrl: {
      type: String,
    },
  }, { timestamps: true });

  Leave = conn.model('Leave', leaveSchema);
  return Leave;
}
