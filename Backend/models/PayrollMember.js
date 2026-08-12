import mongoose from "mongoose";

const PayrollMemberSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: true,
    },
    employeeCode: {
      type: String,
      required: true,
      unique: true,
    },
    pan: {
      type: String,
      default: "",
    },
    uan: {
      type: String,
      default: "",
    },
    doj: {
      type: Date,
      default: Date.now,
    },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other"],
      default: "Male",
    },
    bank: {
      type: String,
      default: "",
    },
    accountNumber: {
      type: String,
      default: "",
    },
    // Static Earnings
    basicSalary: {
      type: Number,
      default: 0,
    },
    houseRentAllowance: {
      type: Number,
      default: 0,
    },
    // Static Deductions
    employeePF: {
      type: Number,
      default: 0,
    },
    professionalTax: {
      type: Number,
      default: 0,
    },
    incomeTax: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export const getPayrollMemberModel = () => {
    return global.dbConnections.adminCore.model("PayrollMember", PayrollMemberSchema);
};
