import { supabase } from "../config/supabaseClient.js";

const formatLeaveRecord = (leave) => {
  if (!leave) return null;
  return {
    _id: leave.id,
    id: leave.id,
    user: leave.user
      ? typeof leave.user === "object"
        ? { _id: leave.user.id, id: leave.user.id, name: leave.user.name }
        : leave.user
      : leave.user_id,
    userId: leave.user_id,
    leaveType: leave.leave_type || leave.leaveType,
    startDate: leave.start_date || leave.startDate,
    endDate: leave.end_date || leave.endDate,
    reason: leave.reason,
    comment: leave.comment || "",
    status: leave.status,
    documentUrl: leave.document_url || leave.documentUrl || "",
    createdAt: leave.created_at || leave.createdAt,
    updatedAt: leave.updated_at || leave.updatedAt,
  };
};

// @desc    Apply for leave
// @route   POST /api/leaves
// @access  Private
export const applyForLeave = async (req, res) => {
  try {
    const { leaveType, startDate, endDate, reason, comment, numberOfDays } = req.body || {};
    const userId = req.admin?.id || req.admin?._id;

    if (!userId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    if (!leaveType || !startDate || !reason) {
      return res
        .status(400)
        .json({ message: "Please provide all required fields (leaveType, startDate, reason)" });
    }

    let correctedStartDate = new Date(startDate);
    if (isNaN(correctedStartDate.getTime())) {
      correctedStartDate = new Date();
    }

    let finalEndDate;
    if (endDate) {
      finalEndDate = new Date(endDate);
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

    const { data: created, error } = await supabase
      .from("leaves")
      .insert([
        {
          user_id: userId,
          leave_type: String(leaveType),
          start_date: correctedStartDate.toISOString(),
          end_date: finalEndDate.toISOString(),
          reason: String(reason),
          comment: comment ? String(comment) : "",
          status: "pending",
        },
      ])
      .select()
      .single();

    if (error) {
      return res.status(500).json({ message: "Failed to create leave request", error: error.message });
    }

    return res.status(201).json(formatLeaveRecord(created));
  } catch (error) {
    console.error("Error in applyForLeave:", error);
    return res.status(500).json({ message: "Server error", detailedError: error.message });
  }
};

// @desc    Get leave history for a user
// @route   GET /api/leaves
// @access  Private
export const getLeaveHistory = async (req, res) => {
  const userId = req.admin?.id || req.admin?._id;
  try {
    const { data: leaves, error } = await supabase
      .from("leaves")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.status(200).json((leaves || []).map(formatLeaveRecord));
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Get all leave requests (for supreme admin)
// @route   GET /api/leaves/all
// @access  Private/Supreme
export const getAllLeaveRequests = async (req, res) => {
  if (req.admin?.role !== "Supreme") {
    return res
      .status(403)
      .json({ message: "Forbidden: Supreme admin access required" });
  }

  try {
    const { data: leaves, error } = await supabase
      .from("leaves")
      .select("*, user:admins(id, name)")
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.status(200).json((leaves || []).map(formatLeaveRecord));
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Update leave status (for supreme admin)
// @route   PUT /api/leaves/:id
// @access  Private/Supreme
export const updateLeaveStatus = async (req, res) => {
  if (req.admin?.role !== "Supreme") {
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
    const { data: updated, error } = await supabase
      .from("leaves")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", leaveId)
      .select()
      .single();

    if (error || !updated) {
      return res.status(404).json({ message: "Leave not found or update failed" });
    }

    res.status(200).json(formatLeaveRecord(updated));
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Upload leave document
// @route   PUT /api/leaves/document/:id
// @access  Private
export const uploadLeaveDocument = async (req, res) => {
  const leaveId = req.params.id;
  const { documentUrl } = req.body;
  const userId = req.admin?.id || req.admin?._id;

  try {
    const { data: leave } = await supabase
      .from("leaves")
      .select("*")
      .eq("id", leaveId)
      .single();

    if (!leave) {
      return res.status(404).json({ message: "Leave not found" });
    }
    if (leave.user_id !== userId) {
      return res.status(401).json({ message: "Not authorized" });
    }

    const { data: updated, error } = await supabase
      .from("leaves")
      .update({ document_url: documentUrl, updated_at: new Date().toISOString() })
      .eq("id", leaveId)
      .select()
      .single();

    if (error) throw error;
    res.status(200).json(formatLeaveRecord(updated));
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
