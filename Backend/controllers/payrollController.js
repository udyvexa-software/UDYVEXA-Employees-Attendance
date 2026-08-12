import { getPayrollMemberModel } from "../models/PayrollMember.js";
import { getPayslipModel } from "../models/Payslip.js";
import { getAdminModels } from "../models/Admin.js";

// Placeholder: Get Admins not already in Payroll
export const getAdminsNotInPayroll = async (req, res) => {
    try {
        const { Admin } = getAdminModels();
        const PayrollMember = getPayrollMemberModel();

        const allAdmins = await Admin.find({}, 'name email');
        const payrollMembers = await PayrollMember.find({}, 'adminId');

        const payrollAdminIds = new Set(payrollMembers.map(pm => pm.adminId.toString()));

        const adminsNotInPayroll = allAdmins.filter(admin => !payrollAdminIds.has(admin._id.toString()));

        res.json(adminsNotInPayroll);
    } catch (error) {
        console.error("Error fetching admins not in payroll:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Placeholder: Add a new Payroll Member
export const addPayrollMember = async (req, res) => {
    try {
        const PayrollMember = getPayrollMemberModel();
        const { adminId } = req.body;

        const existingMember = await PayrollMember.findOne({ adminId });
        if (existingMember) {
            return res.status(409).json({ message: "This admin is already a payroll member." });
        }

        const newMember = new PayrollMember(req.body);
        await newMember.save();

        res.status(201).json(newMember);
    } catch (error) {
        console.error("Error adding payroll member:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Placeholder: Get all Payroll Members
export const getPayrollMembers = async (req, res) => {
    try {
        const PayrollMember = getPayrollMemberModel();
        const members = await PayrollMember.find().populate('adminId', 'name email');
        res.json(members);
    } catch (error) {
        console.error("Error fetching payroll members:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Placeholder: Update a Payroll Member
export const updatePayrollMember = async (req, res) => {
    try {
        const PayrollMember = getPayrollMemberModel();
        const { id } = req.params;
        const updatedMember = await PayrollMember.findByIdAndUpdate(id, req.body, { new: true });
        if (!updatedMember) {
            return res.status(404).json({ message: "Payroll member not found." });
        }
        res.json(updatedMember);
    } catch (error) {
        console.error("Error updating payroll member:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Placeholder: Create a new Payslip
export const createPayslip = async (req, res) => {
    try {
        const Payslip = getPayslipModel();
        const newPayslip = new Payslip(req.body);
        await newPayslip.save();
        res.status(201).json(newPayslip);
    } catch (error) {
        console.error("Error creating payslip:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Placeholder: Get all Payslips (for Supreme Admin)
export const getPayslips = async (req, res) => {
    try {
        const Payslip = getPayslipModel();
        const payslips = await Payslip.find().populate({
            path: 'payrollMemberId',
            populate: {
                path: 'adminId',
                select: 'name email'
            }
        });
        res.json(payslips);
    } catch (error) {
        console.error("Error fetching payslips:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Placeholder: Get my Payslips (for Normal Admin)
export const getMyPayslips = async (req, res) => {
    try {
        const PayrollMember = getPayrollMemberModel();
        const Payslip = getPayslipModel();
        const adminId = req.admin.id;

        const payrollMember = await PayrollMember.findOne({ adminId });
        if (!payrollMember) {
            return res.json([]); // Not a payroll member, return empty array
        }

        const payslips = await Payslip.find({ payrollMemberId: payrollMember._id }).populate({
            path: 'payrollMemberId',
            populate: {
                path: 'adminId',
                select: 'name email'
            }
        });
        res.json(payslips);
    } catch (error) {
        console.error("Error fetching my payslips:", error);
        res.status(500).json({ message: "Server error" });
    }
};
