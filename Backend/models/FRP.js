import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  description: String,
  qty: Number,
  rate: Number,
  amount: Number,
});

const totalsSchema = new mongoose.Schema({
  subTotal: Number,
  discount: Number,
  total: Number,
  paid: Number,
  due: Number,
});

const frpSchema = new mongoose.Schema({
  date: Date,
  admissionId: String,
  studentName: String,
  programName: String,
  creditNoteNumber: String,
  creditDate: Date,
  billTo: String,
  subject: String,
  items: [itemSchema],
  totals: totalsSchema,
}, { timestamps: true });

export const getFRPModel = () => {
    const { adminCore } = global.dbConnections;
    return adminCore.model('FRP', frpSchema);
}