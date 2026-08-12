import mongoose from 'mongoose';

let Holiday;

export function getHolidayModel() {
  if (Holiday) return Holiday;

  const holidaySchema = new mongoose.Schema({
    title: {
      type: String,
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    
  }, { timestamps: true });

  const conn =
    global.dbConnections?.adminCore ||
    mongoose.connections.find((c) => c.name === "AdminCore") ||
    mongoose;

  Holiday = conn.models.Holiday || conn.model('Holiday', holidaySchema);
  return Holiday;
}
