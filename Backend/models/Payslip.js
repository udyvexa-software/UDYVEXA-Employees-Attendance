import mongoose from "mongoose";

const PayslipSchema = new mongoose.Schema(
  {
    payrollMemberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PayrollMember",
      required: true,
    },
    month: {
      type: String, // Format: YYYY-MM
      required: true,
    },
    totalDays: {
      type: Number,
      required: true,
    },
    payableDays: {
      type: Number,
      required: true,
    },
    earnings: [
      {
        label: String,
        amount: Number,
      },
    ],
    deductions: [
      {
        label: String,
        amount: Number,
      },
    ],
    summary: {
      gross: { type: Number, required: true },
      totalDeductions: { type: Number, required: true },
      net: { type: Number, required: true },
    },
  },
  { timestamps: true }
);

export const getPayslipModel = () => {
    return global.dbConnections.adminCore.model("Payslip", PayslipSchema);
}
