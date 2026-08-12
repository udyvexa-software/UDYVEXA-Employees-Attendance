import mongoose from "mongoose";
import { getLeaveModel } from "../models/Leave.js";
import { getAdminModels } from "../models/Admin.js";
import { getHolidayModel } from "../models/Holiday.js";

// @desc    Apply for leave
// @route   POST /api/leaves
// @access  Private
export const applyForLeave = async (req, res) => {
  try {
    const Leave = getLeaveModel();

    const { leaveType, startDate, endDate, reason, comment, numberOfDays } =
      req.body || {};
    const rawUserId = req.admin?._id || req.admin?.id;

    if (!rawUserId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    let userId;
    try {
      userId = new mongoose.Types.ObjectId(rawUserId);
    } catch (e) {
      userId = rawUserId;
    }

    if (!leaveType || !startDate || !reason) {
      return res
        .status(400)
        .json({ message: "Please provide all required fields (leaveType, startDate, reason)" });
    }

    let correctedStartDate;
    if (typeof startDate === "string" && startDate.includes("T")) {
      correctedStartDate = new Date(startDate);
    } else if (typeof startDate === "string") {
      correctedStartDate = new Date(startDate + "T00:00:00Z");
    } else if (startDate instanceof Date) {
      correctedStartDate = startDate;
    } else {
      correctedStartDate = new Date();
    }

    if (isNaN(correctedStartDate.getTime())) {
      correctedStartDate = new Date();
    }

    let finalEndDate;
    if (endDate) {
      if (typeof endDate === "string" && endDate.includes("T")) {
        finalEndDate = new Date(endDate);
      } else if (typeof endDate === "string") {
        finalEndDate = new Date(endDate + "T23:59:59Z");
      } else if (endDate instanceof Date) {
        finalEndDate = endDate;
      } else {
        finalEndDate = new Date(correctedStartDate);
      }
    } else {
      finalEndDate = new Date(correctedStartDate);
      const days = Number(numberOfDays) || 1;
      if (days > 1) {
        finalEndDate.setUTCDate(finalEndDate.getUTCDate() + (days - 1));
      }
    }

    if (isNaN(finalEndDate.getTime())) {
      finalEndDate = new Date(correctedStartDate);
    }

    const newLeave = new Leave({
      user: userId,
      leaveType: String(leaveType),
      startDate: correctedStartDate,
      endDate: finalEndDate,
      reason: String(reason),
      comment: comment ? String(comment) : "",
    });

    const savedLeave = await newLeave.save();
    return res.status(201).json(savedLeave);
  } catch (error) {
    console.error("Error in applyForLeave:", error);
    return res.status(500).json({ message: "Server error", detailedError: error.message });
  }
};

// @desc    Get leave history for a user
// @route   GET /api/leaves
// @access  Private
export const getLeaveHistory = async (req, res) => {
  const Leave = getLeaveModel();
  const userId = req.admin?._id || req.admin?.id;
  try {
    const leaves = await Leave.find({ user: userId }).sort({ createdAt: -1 });
    res.status(200).json(leaves);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Get all leave requests (for supreme admin)
// @route   GET /api/leaves/all
// @access  Private/Supreme
export const getAllLeaveRequests = async (req, res) => {
  const Leave = getLeaveModel();
  if (req.admin.role !== "Supreme") {
    return res
      .status(403)
      .json({ message: "Forbidden: Supreme admin access required" });
  }

  try {
    const leaves = await Leave.find({})
      .populate("user", "name")
      .sort({ createdAt: -1 });
    res.status(200).json(leaves);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Update leave status (for supreme admin)
// @route   PUT /api/leaves/:id
// @access  Private/Supreme
export const updateLeaveStatus = async (req, res) => {
  const Leave = getLeaveModel();
  const Holiday = getHolidayModel();
  if (req.admin.role !== "Supreme") {
    return res
      .status(403)
      .json({ message: "Forbidden: Supreme admin access required" });
  }

  const { status } = req.body;
  const leaveId = req.params.id;

  if (!status || !["approved", "rejected"].includes(status)) {
    return res.status(400).json({ message: "Invalid status" });
  }

  try {
    const leave = await Leave.findById(leaveId);
    if (!leave) {
      return res.status(404).json({ message: "Leave not found" });
    }

    leave.status = status;
    await leave.save();

    if (status === "approved") {
      // Check for holiday overlaps if the leave is approved
      const holidays = await Holiday.find({
        date: {
          $gte: leave.startDate,
          $lte: leave.endDate,
        },
      });

      const overlappingHolidays = holidays.filter((holiday) => {
        const holidayDate = holiday.date.toISOString().split("T")[0];
        const leaveStartDate = leave.startDate.toISOString().split("T")[0];
        const leaveEndDate = leave.endDate.toISOString().split("T")[0];

        // Simple check: if holiday date falls within leave period
        // In a more robust system, you'd iterate day by day.
        return holidayDate >= leaveStartDate && holidayDate <= leaveEndDate;
      });

      if (overlappingHolidays.length > 0) {
        console.log(
          `Leave ${leave._id} overlaps with holidays:`,
          overlappingHolidays.map((h) => h.title),
        );
        // TODO: In a real system, you would adjust the user's leave balance
        // so that these overlapping days are not deducted from their leave quota.
        // This would require fields like 'earnedLeaves', 'takenLeaves', etc.,
        // in the Admin model and a more sophisticated balance management system.
      }
    }

    res.status(200).json(leave);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Upload leave document
// @route   PUT /api/leaves/document/:id
// @access  Private
export const uploadLeaveDocument = async (req, res) => {
  const Leave = getLeaveModel();
  const leaveId = req.params.id;
  // This is a placeholder. In a real app, you'd handle file uploads with something like multer.
  // For now, we'll just save a dummy URL.
  const { documentUrl } = req.body;

  try {
    const leave = await Leave.findById(leaveId);
    if (!leave) {
      return res.status(404).json({ message: "Leave not found" });
    }
    if (leave.user.toString() !== req.admin.id) {
      return res.status(401).json({ message: "Not authorized" });
    }
    if (leave.leaveType !== "emergency") {
      return res.status(400).json({
        message: "Documents can only be uploaded for emergency leaves",
      });
    }

    leave.documentUrl = documentUrl;
    await leave.save();
    res.status(200).json(leave);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
