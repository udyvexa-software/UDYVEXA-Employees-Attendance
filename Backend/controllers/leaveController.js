import { supabase } from "../config/supabaseClient.js";
import { createNotificationHelper } from "./notificationController.js";
import {
  isPlaceholderUrl,
  isCloudinaryReference,
  extractCloudinaryPublicId,
  uploadLeaveDocumentToCloudinary,
  getCloudinaryDocumentView,
  streamCloudinaryDocument,
  deleteCloudinaryDocument,
} from "../services/cloudinaryService.js";

const formatLeaveRecord = (leave) => {
  if (!leave) return null;
  const rawDoc = leave.document_url || leave.documentUrl || "";
  const isPlaceholder = isPlaceholderUrl(rawDoc);
  const isCloudinary = isCloudinaryReference(rawDoc);

  return {
    _id: leave.id,
    id: leave.id,
    user: leave.user
      ? typeof leave.user === "object"
        ? {
            _id: leave.user.id,
            id: leave.user.id,
            name: leave.user.name,
            email: leave.user.email,
          }
        : leave.user
      : leave.user_id,
    userId: leave.user_id,
    leaveType: leave.leave_type || leave.leaveType,
    startDate: leave.start_date || leave.startDate,
    endDate: leave.end_date || leave.endDate,
    reason: leave.reason,
    comment: leave.comment || "",
    status: leave.status,
    documentUrl: rawDoc,
    hasDocument: Boolean(rawDoc && !isPlaceholder),
    isPlaceholderDocument: isPlaceholder,
    isCloudinary,
    createdAt: leave.created_at || leave.createdAt,
    updatedAt: leave.updated_at || leave.updatedAt,
  };
};

// @desc    Apply for leave
// @route   POST /api/leaves
// @access  Private
export const applyForLeave = async (req, res) => {
  try {
    const { leaveType, startDate, endDate, reason, comment, numberOfDays } =
      req.body || {};
    const userId = req.admin?.id || req.admin?._id;

    if (!userId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    if (!leaveType || !startDate || !reason) {
      return res.status(400).json({
        message:
          "Please provide all required fields (leaveType, startDate, reason)",
      });
    }

    // Emergency Leave validation: 1 or 2 days duration only, within today or next 2 days
    if (String(leaveType).toLowerCase() === "emergency") {
      const startParts = String(startDate).split("T")[0].split("-").map(Number);
      const targetEndStr = endDate || startDate;
      const endParts = String(targetEndStr).split("T")[0].split("-").map(Number);

      const startUtc = Date.UTC(startParts[0], startParts[1] - 1, startParts[2]);
      const endUtc = Date.UTC(endParts[0], endParts[1] - 1, endParts[2]);

      if (endUtc < startUtc) {
        return res.status(400).json({
          message: "Emergency leave End Date cannot be earlier than Start Date.",
        });
      }

      const diffDays = Math.round((endUtc - startUtc) / (1000 * 60 * 60 * 24)) + 1;
      if (diffDays < 1 || diffDays > 2) {
        return res.status(400).json({
          message: "Emergency leave duration can only be 1 or 2 days.",
        });
      }

      // Allowed date range: today or next 2 days (Today, Tomorrow, Day after tomorrow)
      const now = new Date();
      const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      const maxAllowedUtc = todayUtc + 2 * 24 * 60 * 60 * 1000;
      const minAllowedUtc = todayUtc - 14 * 60 * 60 * 1000; // timezone cushion for western clients

      if (startUtc < minAllowedUtc || startUtc > maxAllowedUtc) {
        return res.status(400).json({
          message: "Emergency leave can be requested for today or the next 2 days only.",
        });
      }

      if (endUtc > maxAllowedUtc) {
        return res.status(400).json({
          message: "Emergency leave End Date cannot exceed the day after tomorrow.",
        });
      }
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

    let documentUrl = "";

    // Upload directly to Cloudinary (Zero local storage, Zero Supabase storage for files)
    if (req.file) {
      try {
        const uploadResult = await uploadLeaveDocumentToCloudinary({
          buffer: req.file.buffer,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          userId,
        });
        documentUrl = uploadResult.storageRef;
      } catch (uploadErr) {
        console.error("Cloudinary upload error on applyForLeave:", uploadErr);
        return res.status(400).json({
          message: uploadErr.message || "Failed to upload document to Cloudinary.",
        });
      }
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
          document_url: documentUrl,
        },
      ])
      .select()
      .single();

    if (error) {
      // Clean up uploaded Cloudinary file if DB insertion failed
      if (documentUrl && isCloudinaryReference(documentUrl)) {
        await deleteCloudinaryDocument(documentUrl);
      }
      return res.status(500).json({
        message: "Failed to create leave request",
        error: error.message,
      });
    }

    try {
      const applicantName = req.admin?.name || "An employee";
      const leaveTypeName = leaveType || "Leave";
      const startStr = correctedStartDate.toISOString().split("T")[0];
      const endStr = finalEndDate.toISOString().split("T")[0];

      // Notify Supreme Admins and HR / Management approvers
      const { data: approvers } = await supabase
        .from("admins")
        .select("id, name, role")
        .or("role.eq.Supreme,role.ilike.%HR%,role.ilike.%Manager%");

      if (Array.isArray(approvers)) {
        for (const approver of approvers) {
          if (String(approver.id) === String(userId)) continue;
          await createNotificationHelper({
            title: `New Leave Request: ${applicantName}`,
            message: `${applicantName} submitted a ${leaveTypeName} leave request (${startStr} to ${endStr}).`,
            type: "leave_request",
            sender: userId,
            recipient: approver.id,
            targetTab: "attendance",
            targetId: created.id,
          });
        }
      }
    } catch (notifErr) {
      console.error("Error sending leave application notifications:", notifErr);
    }

    return res.status(201).json(formatLeaveRecord(created));
  } catch (error) {
    console.error("Error in applyForLeave:", error);
    return res
      .status(500)
      .json({ message: "Server error", detailedError: error.message });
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

// @desc    Get all leave requests (for supreme admin or authorized users)
// @route   GET /api/leaves/all
// @access  Private/Supreme
export const getAllLeaveRequests = async (req, res) => {
  const isSupreme = req.admin?.role === "Supreme";
  const hasAttendancePerm = Boolean(req.admin?.permissions?.attendance);

  if (!isSupreme && !hasAttendancePerm) {
    return res
      .status(403)
      .json({ message: "Forbidden: Supreme admin or attendance access required" });
  }

  try {
    const { data: leaves, error } = await supabase
      .from("leaves")
      .select("*, user:admins(id, name, email)")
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
  const isSupreme = req.admin?.role === "Supreme";
  const hasAttendancePerm = Boolean(req.admin?.permissions?.attendance);

  if (!isSupreme && !hasAttendancePerm) {
    return res
      .status(403)
      .json({ message: "Forbidden: Supreme admin or attendance access required" });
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
      return res
        .status(404)
        .json({ message: "Leave not found or update failed" });
    }

    try {
      const employeeId = updated.user_id;
      const adminId = req.admin?.id || req.admin?._id;
      const adminName = req.admin?.name || "Admin";
      const leaveTypeName = updated.leave_type || "Leave";
      const statusText = status === "approved" ? "Approved" : "Rejected";

      if (employeeId && String(employeeId) !== String(adminId)) {
        await createNotificationHelper({
          title: `Leave Request ${statusText}`,
          message: `Your ${leaveTypeName} leave request has been ${status} by ${adminName}.`,
          type: `leave_${status}`,
          sender: adminId,
          recipient: employeeId,
          targetTab: "attendance",
          targetId: updated.id,
        });
      }
    } catch (notifErr) {
      console.error("Error sending leave status notification:", notifErr);
    }

    res.status(200).json(formatLeaveRecord(updated));
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Upload or attach document to an existing leave request using Cloudinary
// @route   PUT /api/leaves/document/:id or POST /api/leaves/:id/document
// @access  Private
export const uploadLeaveDocument = async (req, res) => {
  const leaveId = req.params.id;
  const userId = req.admin?.id || req.admin?._id;
  const userRole = req.admin?.role;

  try {
    const { data: leave, error: fetchError } = await supabase
      .from("leaves")
      .select("*")
      .eq("id", leaveId)
      .single();

    if (fetchError || !leave) {
      return res.status(404).json({ message: "Leave request not found" });
    }

    const isOwner = String(leave.user_id) === String(userId);
    const isSupreme = userRole === "Supreme";
    if (!isOwner && !isSupreme) {
      return res.status(403).json({
        message: "Not authorized to upload documents for this leave request.",
      });
    }

    let fileBuffer = null;
    let originalName = "document.pdf";
    let mimeType = "application/pdf";

    if (req.file) {
      fileBuffer = req.file.buffer;
      originalName = req.file.originalname;
      mimeType = req.file.mimetype;
    } else if (req.body?.file) {
      const base64Data = req.body.file;
      const match = base64Data.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,/);
      if (match) {
        mimeType = match[1];
      }
      fileBuffer = Buffer.from(
        base64Data.replace(/^data:[^;]+;base64,/, ""),
        "base64"
      );
      if (req.body.fileName) {
        originalName = req.body.fileName;
      }
    } else if (req.body?.documentUrl) {
      if (isPlaceholderUrl(req.body.documentUrl)) {
        return res.status(400).json({
          message:
            "Placeholder URLs (e.g. example.com) cannot be used as document references. Please upload a real document (PDF, JPEG, PNG, or WebP).",
        });
      }
    }

    if (!fileBuffer) {
      return res.status(400).json({
        message:
          "Please select a valid document (PDF, JPEG, PNG, or WebP) to upload.",
      });
    }

    // Upload directly to Cloudinary
    const uploadResult = await uploadLeaveDocumentToCloudinary({
      buffer: fileBuffer,
      originalName,
      mimeType,
      leaveId,
      userId,
    });

    // Clean up previous Cloudinary file if it exists
    const oldDocUrl = leave.document_url;
    if (oldDocUrl && isCloudinaryReference(oldDocUrl)) {
      await deleteCloudinaryDocument(oldDocUrl);
    }

    // Update database record with the new Cloudinary reference
    const { data: updated, error: updateError } = await supabase
      .from("leaves")
      .update({
        document_url: uploadResult.storageRef,
        updated_at: new Date().toISOString(),
      })
      .eq("id", leaveId)
      .select()
      .single();

    if (updateError) {
      await deleteCloudinaryDocument(uploadResult.storageRef);
      throw updateError;
    }

    return res.status(200).json({
      success: true,
      message: "Document uploaded successfully to Cloudinary.",
      publicId: uploadResult.publicId,
      leave: formatLeaveRecord(updated),
    });
  } catch (error) {
    console.error("Error in uploadLeaveDocument (Cloudinary):", error);
    return res.status(500).json({
      message: error.message || "Failed to upload document to Cloudinary.",
    });
  }
};

// @desc    Get Cloudinary view / signed URL for viewing a leave document
// @route   GET /api/leaves/:id/document-url
// @access  Private
export const getLeaveDocumentUrl = async (req, res) => {
  const leaveId = req.params.id;
  const userId = req.admin?.id || req.admin?._id;
  const userRole = req.admin?.role;
  const hasAttendancePerm = Boolean(req.admin?.permissions?.attendance);

  try {
    const { data: leave, error: fetchError } = await supabase
      .from("leaves")
      .select("*")
      .eq("id", leaveId)
      .single();

    if (fetchError || !leave) {
      return res.status(404).json({ message: "Leave request not found." });
    }

    // Authorization: User must be owner, Supreme Admin, or have attendance permission
    const isOwner = String(leave.user_id) === String(userId);
    const isSupreme = userRole === "Supreme";
    if (!isOwner && !isSupreme && !hasAttendancePerm) {
      return res.status(403).json({
        message: "Unauthorized: You do not have permission to view this document.",
      });
    }

    const docRef = leave.document_url || "";

    if (!docRef || docRef.trim() === "") {
      return res.status(404).json({
        hasDocument: false,
        message: "No document has been uploaded for this leave request.",
      });
    }

    if (isPlaceholderUrl(docRef)) {
      return res.status(400).json({
        hasDocument: false,
        isPlaceholder: true,
        placeholderUrl: docRef,
        message:
          "This leave request contains a placeholder URL from earlier testing. The actual file was not uploaded to storage. Please upload the real document.",
      });
    }

    // Retrieve Cloudinary document preview / signed view info
    if (isCloudinaryReference(docRef) || extractCloudinaryPublicId(docRef)) {
      const cloudInfo = await getCloudinaryDocumentView(docRef);
      return res.status(200).json({
        success: true,
        hasDocument: true,
        isCloudinary: true,
        publicId: cloudInfo.publicId,
        signedUrl: cloudInfo.viewUrl,
        viewUrl: cloudInfo.viewUrl,
        downloadUrl: cloudInfo.downloadUrl,
        fileName: cloudInfo.fileName,
        storagePath: docRef,
      });
    }

    // Fallback if legacy or direct URL
    return res.status(200).json({
      success: true,
      hasDocument: true,
      signedUrl: docRef,
      viewUrl: docRef,
      fileName: "leave_document.pdf",
      storagePath: docRef,
    });
  } catch (error) {
    console.error("Error in getLeaveDocumentUrl:", error);
    return res.status(500).json({
      message: error.message || "Failed to generate document access URL.",
    });
  }
};

// @desc    Direct authenticated document stream endpoint for Cloudinary
// @route   GET /api/leaves/:id/document
// @access  Private
export const streamLeaveDocument = async (req, res) => {
  const leaveId = req.params.id;
  const userId = req.admin?.id || req.admin?._id;
  const userRole = req.admin?.role;
  const hasAttendancePerm = Boolean(req.admin?.permissions?.attendance);

  try {
    const { data: leave, error: fetchError } = await supabase
      .from("leaves")
      .select("*")
      .eq("id", leaveId)
      .single();

    if (fetchError || !leave) {
      return res.status(404).send("Leave request not found");
    }

    const isOwner = String(leave.user_id) === String(userId);
    const isSupreme = userRole === "Supreme";
    if (!isOwner && !isSupreme && !hasAttendancePerm) {
      return res.status(403).send("Unauthorized to view this document");
    }

    const docRef = leave.document_url || "";
    if (!docRef || isPlaceholderUrl(docRef)) {
      return res
        .status(404)
        .send("No valid document uploaded for this leave request.");
    }

    const docStream = await streamCloudinaryDocument(docRef);
    res.setHeader("Content-Type", docStream.mimeType || "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${encodeURIComponent(docStream.fileName || "leave_document.pdf")}"`
    );
    if (docStream.contentLength) {
      res.setHeader("Content-Length", docStream.contentLength);
    }

    docStream.stream.pipe(res);
  } catch (error) {
    console.error("Error in streamLeaveDocument:", error);
    return res
      .status(500)
      .send(`Failed to load document from Cloudinary: ${error.message || "Unknown error"}`);
  }
};
