import { supabase } from "../config/supabaseClient.js";
import { createNotificationHelper } from "./notificationController.js";
import { emitLeaveRealtimeEvent } from "../services/realtimeService.js";
import {
  isPlaceholderUrl,
  isCloudinaryReference,
  extractCloudinaryPublicId,
  uploadLeaveDocumentToCloudinary,
  getCloudinaryDocumentView,
  streamCloudinaryDocument,
  deleteCloudinaryDocument,
} from "../services/cloudinaryService.js";

export const toCalendarDateString = (dateVal) => {
  if (!dateVal) return "";
  if (typeof dateVal === "string") {
    const match = dateVal.trim().match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

const parseLeaveCommentMetadata = (rawComment) => {
  if (typeof rawComment === "string" && rawComment.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(rawComment);
      if (parsed && typeof parsed === "object" && "revokeReason" in parsed) {
        return {
          adminComment: parsed.adminComment || "",
          revokeReason: parsed.revokeReason || "",
          revokedFrom: parsed.revokedFrom || "",
          revokedAt: parsed.revokedAt || null,
        };
      }
    } catch {
      // Fallback to plain comment text if JSON parse fails
    }
  }
  return {
    adminComment: rawComment || "",
    revokeReason: "",
    revokedFrom: "",
    revokedAt: null,
  };
};

const formatLeaveRecord = (leave) => {
  if (!leave) return null;
  const rawDoc = leave.document_url || leave.documentUrl || "";
  const isPlaceholder = isPlaceholderUrl(rawDoc);
  const isCloudinary = isCloudinaryReference(rawDoc);

  const cleanStartDate = toCalendarDateString(leave.start_date || leave.startDate);
  const cleanEndDate = toCalendarDateString(leave.end_date || leave.endDate) || cleanStartDate;
  const { adminComment, revokeReason, revokedFrom, revokedAt } =
    parseLeaveCommentMetadata(leave.comment);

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
    startDate: cleanStartDate,
    endDate: cleanEndDate,
    reason: leave.reason,
    comment: adminComment,
    revokeReason,
    revokedFrom,
    revokedAt,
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

    if (req.admin?.role === "Supreme") {
      return res.status(403).json({
        message: "Forbidden: Super Admin cannot submit personal leave requests.",
      });
    }

    if (!leaveType || !startDate || !reason) {
      return res.status(400).json({
        message:
          "Please provide all required fields (leaveType, startDate, reason)",
      });
    }

    const normalizedLeaveType = String(leaveType).trim().toLowerCase();
    if (!["scheduled", "emergency"].includes(normalizedLeaveType)) {
      return res.status(400).json({
        message: "Invalid leaveType. Must be 'scheduled' or 'emergency'.",
      });
    }

    // Treat dates as pure calendar dates (YYYY-MM-DD)
    const cleanStartDate = toCalendarDateString(startDate);
    if (!cleanStartDate) {
      return res.status(400).json({ message: "Invalid start date format. Expected YYYY-MM-DD." });
    }

    let cleanEndDate = endDate ? toCalendarDateString(endDate) : "";
    if (!cleanEndDate) {
      const days = Number(numberOfDays) || 1;
      const [sy, sm, sd] = cleanStartDate.split("-").map(Number);
      const d = new Date(Date.UTC(sy, sm - 1, sd));
      if (days > 1) {
        d.setUTCDate(d.getUTCDate() + (days - 1));
      }
      cleanEndDate = toCalendarDateString(d);
    }

    if (cleanEndDate < cleanStartDate) {
      return res.status(400).json({
        message: "Leave End Date cannot be earlier than Start Date.",
      });
    }

    const getISTTodayStr = () =>
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());

    // Emergency Leave validation: 1 or 2 days duration only, within today or next 2 days (IST)
    if (normalizedLeaveType === "emergency") {
      const [startYear, startMonth, startDay] = cleanStartDate.split("-").map(Number);
      const [endYear, endMonth, endDay] = cleanEndDate.split("-").map(Number);

      const startUtc = Date.UTC(startYear, startMonth - 1, startDay);
      const endUtc = Date.UTC(endYear, endMonth - 1, endDay);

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

      // Allowed date range: today or next 2 days in IST (Today, Tomorrow, Day after tomorrow)
      const istTodayStr = getISTTodayStr();
      const [ty, tm, td] = istTodayStr.split("-").map(Number);
      const maxAllowedDate = new Date(Date.UTC(ty, tm - 1, td + 2));
      const maxAllowedStr = toCalendarDateString(maxAllowedDate);

      if (cleanStartDate < istTodayStr || cleanStartDate > maxAllowedStr) {
        return res.status(400).json({
          message: "Emergency leave can be requested for today or the next 2 days only.",
        });
      }

      if (cleanEndDate > maxAllowedStr) {
        return res.status(400).json({
          message: "Emergency leave End Date cannot exceed the day after tomorrow.",
        });
      }
    } else if (normalizedLeaveType === "scheduled") {
      // Scheduled leave requires at least 7 days advance notice (IST calendar date)
      const istTodayStr = getISTTodayStr();
      const [ty, tm, td] = istTodayStr.split("-").map(Number);
      const minScheduledDate = new Date(Date.UTC(ty, tm - 1, td + 7));
      const minScheduledStr = toCalendarDateString(minScheduledDate);

      if (cleanStartDate < minScheduledStr) {
        return res.status(400).json({
          message: `Scheduled leave must be requested at least 7 days in advance (earliest: ${minScheduledStr}).`,
        });
      }
    }

    // Duplicate & Overlap Check: prevent duplicate or overlapping pending/approved leave requests
    const { data: existingActiveLeaves, error: checkErr } = await supabase
      .from("leaves")
      .select("id, leave_type, start_date, end_date, status")
      .eq("user_id", userId)
      .in("status", ["pending", "approved"]);

    if (checkErr) {
      console.error("Error checking existing active leaves:", checkErr);
      return res.status(500).json({ message: "Failed to validate existing leave requests." });
    }

    if (Array.isArray(existingActiveLeaves)) {
      for (const existing of existingActiveLeaves) {
        const existStart = toCalendarDateString(existing.start_date);
        const existEnd = toCalendarDateString(existing.end_date) || existStart;

        // Check if date ranges overlap: cleanStartDate <= existEnd && cleanEndDate >= existStart
        if (cleanStartDate <= existEnd && cleanEndDate >= existStart) {
          const isIdentical = cleanStartDate === existStart && cleanEndDate === existEnd;
          const statusLabel = existing.status || "active";
          const conflictRange = existStart === existEnd ? existStart : `${existStart} to ${existEnd}`;
          const selectedRange = cleanStartDate === cleanEndDate ? cleanStartDate : `${cleanStartDate} to ${cleanEndDate}`;

          const message = isIdentical
            ? `You already have an active (${statusLabel}) leave request for ${conflictRange}. Duplicate leave requests are not permitted.`
            : `You already have an active (${statusLabel}) leave request for ${conflictRange}, which overlaps with your selected date range (${selectedRange}).`;

          return res.status(409).json({
            message,
            conflict: {
              id: existing.id,
              status: existing.status,
              leaveType: existing.leave_type,
              startDate: existStart,
              endDate: existEnd,
            },
          });
        }
      }

      // Annual balance enforcement (unified 30-day pool per calendar year)
      const ANNUAL_LEAVE_LIMIT = 30;
      const targetYear = cleanStartDate.slice(0, 4);
      const requestedDays =
        Math.round(
          (Date.parse(`${cleanEndDate}T00:00:00Z`) - Date.parse(`${cleanStartDate}T00:00:00Z`)) /
            (1000 * 60 * 60 * 24)
        ) + 1;

      const countDays = (sStr, eStr) => {
        const diff =
          Math.round(
            (Date.parse(`${eStr}T00:00:00Z`) - Date.parse(`${sStr}T00:00:00Z`)) /
              (1000 * 60 * 60 * 24)
          ) + 1;
        return diff > 0 ? diff : 1;
      };

      let usedDays = 0;
      for (const existing of existingActiveLeaves) {
        if (existing.status !== "approved") continue;
        const existStart = toCalendarDateString(existing.start_date);
        const existEnd = toCalendarDateString(existing.end_date) || existStart;
        if (existStart.slice(0, 4) !== targetYear) continue;
        usedDays += countDays(existStart, existEnd);
      }

      if (usedDays + requestedDays > ANNUAL_LEAVE_LIMIT) {
        const remaining = Math.max(0, ANNUAL_LEAVE_LIMIT - usedDays);
        return res.status(400).json({
          message: `Insufficient annual leave balance for ${targetYear}. Remaining: ${remaining} day(s) out of ${ANNUAL_LEAVE_LIMIT}, Requested: ${requestedDays} day(s).`,
        });
      }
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
          leave_type: normalizedLeaveType,
          start_date: cleanStartDate,
          end_date: cleanEndDate,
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
      const startStr = cleanStartDate;
      const endStr = cleanEndDate;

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
            targetTab: "leave-management",
            targetId: created.id,
          });
        }
      }
    } catch (notifErr) {
      console.error("Error sending leave application notifications:", notifErr);
    }

    const formattedCreated = formatLeaveRecord(created);
    await emitLeaveRealtimeEvent({ type: "LEAVE_CREATED", leave: formattedCreated });

    return res.status(201).json(formattedCreated);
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

// @desc    Get all leave requests (Supreme Admin only)
// @route   GET /api/leaves/all
// @access  Private/Supreme
export const getAllLeaveRequests = async (req, res) => {
  const isSupreme = req.admin?.role === "Supreme";

  if (!isSupreme) {
    return res
      .status(403)
      .json({ message: "Forbidden: Supreme admin access required" });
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

  if (!isSupreme) {
    return res
      .status(403)
      .json({ message: "Forbidden: Supreme admin access required" });
  }

  const { status } = req.body || {};
  const leaveId = req.params.id;
  const adminId = req.admin?.id || req.admin?._id;

  if (!status || !["approved", "rejected"].includes(status)) {
    return res.status(400).json({ message: "Invalid status" });
  }

  try {
    const { data: existingLeave, error: fetchErr } = await supabase
      .from("leaves")
      .select("*")
      .eq("id", leaveId)
      .single();

    if (fetchErr || !existingLeave) {
      return res.status(404).json({ message: "Leave not found" });
    }

    if (String(existingLeave.user_id) === String(adminId)) {
      return res.status(403).json({ message: "Forbidden: Cannot approve or reject your own leave request." });
    }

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
          targetTab: "leave-management",
          targetId: updated.id,
        });
      }
    } catch (notifErr) {
      console.error("Error sending leave status notification:", notifErr);
    }

    const formattedUpdated = formatLeaveRecord(updated);
    await emitLeaveRealtimeEvent({ type: "LEAVE_UPDATED", leave: formattedUpdated });

    res.status(200).json(formattedUpdated);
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

  try {
    const { data: leave, error: fetchError } = await supabase
      .from("leaves")
      .select("*")
      .eq("id", leaveId)
      .single();

    if (fetchError || !leave) {
      return res.status(404).json({ message: "Leave request not found." });
    }

    // Authorization: User must be owner or Supreme Admin
    const isOwner = String(leave.user_id) === String(userId);
    const isSupreme = userRole === "Supreme";
    if (!isOwner && !isSupreme) {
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
    if (!isOwner && !isSupreme) {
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

// @desc    Edit a pending leave request (employee edit before admin decision)
// @route   PATCH /api/leaves/:id
// @access  Private
export const updatePendingLeave = async (req, res) => {
  const leaveId = req.params.id;
  const userId = req.admin?.id || req.admin?._id;

  if (!userId) {
    return res.status(401).json({ message: "User not authenticated" });
  }

  try {
    const { data: existingLeave, error: fetchErr } = await supabase
      .from("leaves")
      .select("*")
      .eq("id", leaveId)
      .single();

    if (fetchErr || !existingLeave) {
      return res.status(404).json({ message: "Leave request not found" });
    }

    if (String(existingLeave.user_id) !== String(userId)) {
      return res.status(403).json({
        message: "Forbidden: You can only edit your own leave requests.",
      });
    }

    if (existingLeave.status !== "pending") {
      return res.status(400).json({
        message:
          "Only pending leave requests can be edited before an admin decision.",
      });
    }

    const { leaveType, startDate, endDate, reason, numberOfDays } = req.body || {};

    const existingType = String(existingLeave.leave_type || "").trim().toLowerCase();
    const existingStart = toCalendarDateString(existingLeave.start_date);
    const existingEnd = toCalendarDateString(existingLeave.end_date) || existingStart;

    const normalizedLeaveType =
      leaveType !== undefined ? String(leaveType).trim().toLowerCase() : existingType;

    if (!["scheduled", "emergency"].includes(normalizedLeaveType)) {
      return res.status(400).json({
        message: "Invalid leaveType. Must be 'scheduled' or 'emergency'.",
      });
    }

    const cleanReason =
      reason !== undefined ? String(reason).trim() : String(existingLeave.reason || "").trim();
    if (!cleanReason) {
      return res.status(400).json({
        message: "Please provide a reason for your leave request.",
      });
    }

    const cleanStartDate =
      startDate !== undefined ? toCalendarDateString(startDate) : existingStart;
    if (!cleanStartDate) {
      return res.status(400).json({
        message: "Invalid start date format. Expected YYYY-MM-DD.",
      });
    }

    let cleanEndDate =
      endDate !== undefined ? toCalendarDateString(endDate) : "";
    if (!cleanEndDate) {
      if (endDate === undefined && startDate === undefined) {
        cleanEndDate = existingEnd;
      } else if (numberOfDays) {
        const days = Number(numberOfDays) || 1;
        const [sy, sm, sd] = cleanStartDate.split("-").map(Number);
        const d = new Date(Date.UTC(sy, sm - 1, sd));
        if (days > 1) {
          d.setUTCDate(d.getUTCDate() + (days - 1));
        }
        cleanEndDate = toCalendarDateString(d);
      } else {
        cleanEndDate = cleanStartDate;
      }
    }

    if (cleanEndDate < cleanStartDate) {
      return res.status(400).json({
        message: "Leave End Date cannot be earlier than Start Date.",
      });
    }

    const typeChanged = normalizedLeaveType !== existingType;
    const datesChanged =
      cleanStartDate !== existingStart || cleanEndDate !== existingEnd;

    const getISTTodayStr = () =>
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());

    if (normalizedLeaveType === "emergency") {
      const [startYear, startMonth, startDay] = cleanStartDate.split("-").map(Number);
      const [endYear, endMonth, endDay] = cleanEndDate.split("-").map(Number);
      const startUtc = Date.UTC(startYear, startMonth - 1, startDay);
      const endUtc = Date.UTC(endYear, endMonth - 1, endDay);
      const diffDays = Math.round((endUtc - startUtc) / (1000 * 60 * 60 * 24)) + 1;

      if (diffDays < 1 || diffDays > 2) {
        return res.status(400).json({
          message: "Emergency leave duration can only be 1 or 2 days.",
        });
      }

      if (typeChanged || datesChanged) {
        const istTodayStr = getISTTodayStr();
        const [ty, tm, td] = istTodayStr.split("-").map(Number);
        const maxAllowedStr = toCalendarDateString(new Date(Date.UTC(ty, tm - 1, td + 2)));

        if (cleanStartDate < istTodayStr || cleanStartDate > maxAllowedStr) {
          return res.status(400).json({
            message:
              "Emergency leave can be requested for today or the next 2 days only.",
          });
        }

        if (cleanEndDate > maxAllowedStr) {
          return res.status(400).json({
            message:
              "Emergency leave End Date cannot exceed the day after tomorrow.",
          });
        }
      }
    } else if (normalizedLeaveType === "scheduled" && (typeChanged || cleanStartDate !== existingStart)) {
      const istTodayStr = getISTTodayStr();
      const [ty, tm, td] = istTodayStr.split("-").map(Number);
      const minScheduledStr = toCalendarDateString(new Date(Date.UTC(ty, tm - 1, td + 7)));

      if (cleanStartDate < minScheduledStr) {
        return res.status(400).json({
          message: `Scheduled leave must be requested at least 7 days in advance (earliest: ${minScheduledStr}).`,
        });
      }
    }

    // Duplicate & Overlap Check (excluding the leave being edited)
    const { data: existingActiveLeaves, error: checkErr } = await supabase
      .from("leaves")
      .select("id, leave_type, start_date, end_date, status")
      .eq("user_id", userId)
      .in("status", ["pending", "approved"])
      .neq("id", leaveId);

    if (checkErr) {
      console.error("Error checking existing active leaves:", checkErr);
      return res.status(500).json({ message: "Failed to validate existing leave requests." });
    }

    if (Array.isArray(existingActiveLeaves)) {
      for (const existing of existingActiveLeaves) {
        const existStart = toCalendarDateString(existing.start_date);
        const existEnd = toCalendarDateString(existing.end_date) || existStart;

        if (cleanStartDate <= existEnd && cleanEndDate >= existStart) {
          const isIdentical = cleanStartDate === existStart && cleanEndDate === existEnd;
          const statusLabel = existing.status || "active";
          const conflictRange = existStart === existEnd ? existStart : `${existStart} to ${existEnd}`;
          const selectedRange =
            cleanStartDate === cleanEndDate ? cleanStartDate : `${cleanStartDate} to ${cleanEndDate}`;

          const message = isIdentical
            ? `You already have an active (${statusLabel}) leave request for ${conflictRange}. Duplicate leave requests are not permitted.`
            : `You already have an active (${statusLabel}) leave request for ${conflictRange}, which overlaps with your selected date range (${selectedRange}).`;

          return res.status(409).json({
            message,
            conflict: {
              id: existing.id,
              status: existing.status,
              leaveType: existing.leave_type,
              startDate: existStart,
              endDate: existEnd,
            },
          });
        }
      }

      // Annual balance enforcement (unified 30-day pool per calendar year)
      const ANNUAL_LEAVE_LIMIT = 30;
      const targetYear = cleanStartDate.slice(0, 4);
      const countDays = (sStr, eStr) => {
        const diff =
          Math.round(
            (Date.parse(`${eStr}T00:00:00Z`) - Date.parse(`${sStr}T00:00:00Z`)) /
              (1000 * 60 * 60 * 24)
          ) + 1;
        return diff > 0 ? diff : 1;
      };
      const requestedDays = countDays(cleanStartDate, cleanEndDate);

      let usedDays = 0;
      for (const existing of existingActiveLeaves) {
        if (existing.status !== "approved") continue;
        const existStart = toCalendarDateString(existing.start_date);
        const existEnd = toCalendarDateString(existing.end_date) || existStart;
        if (existStart.slice(0, 4) !== targetYear) continue;
        usedDays += countDays(existStart, existEnd);
      }

      if (usedDays + requestedDays > ANNUAL_LEAVE_LIMIT) {
        const remaining = Math.max(0, ANNUAL_LEAVE_LIMIT - usedDays);
        return res.status(400).json({
          message: `Insufficient annual leave balance for ${targetYear}. Remaining: ${remaining} day(s) out of ${ANNUAL_LEAVE_LIMIT}, Requested: ${requestedDays} day(s).`,
        });
      }
    }

    let uploadedDocRef = null;
    if (req.file) {
      try {
        const uploadResult = await uploadLeaveDocumentToCloudinary({
          buffer: req.file.buffer,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          leaveId,
          userId,
        });
        uploadedDocRef = uploadResult.storageRef;
      } catch (uploadErr) {
        console.error("Cloudinary upload error on updatePendingLeave:", uploadErr);
        return res.status(400).json({
          message: uploadErr.message || "Failed to upload document to Cloudinary.",
        });
      }
    }

    const updatePayload = {
      leave_type: normalizedLeaveType,
      start_date: cleanStartDate,
      end_date: cleanEndDate,
      reason: cleanReason,
      updated_at: new Date().toISOString(),
    };
    if (uploadedDocRef) {
      updatePayload.document_url = uploadedDocRef;
    }

    const { data: updated, error: updateErr } = await supabase
      .from("leaves")
      .update(updatePayload)
      .eq("id", leaveId)
      .eq("user_id", userId)
      .eq("status", "pending")
      .select("*, user:admins(id, name, email)")
      .single();

    if (updateErr || !updated) {
      if (uploadedDocRef && isCloudinaryReference(uploadedDocRef)) {
        await deleteCloudinaryDocument(uploadedDocRef);
      }
      // PGRST116 means no rows matched (likely decided concurrently by admin)
      if (updateErr?.code === "PGRST116" || !updated) {
        return res.status(409).json({
          message:
            "This leave request can no longer be edited because a decision has already been made.",
        });
      }
      return res.status(500).json({
        message: "Failed to update leave request",
        error: updateErr.message,
      });
    }

    if (
      uploadedDocRef &&
      existingLeave.document_url &&
      isCloudinaryReference(existingLeave.document_url)
    ) {
      try {
        await deleteCloudinaryDocument(existingLeave.document_url);
      } catch (docErr) {
        console.error("Failed to delete old Cloudinary leave document:", docErr);
      }
    }

    try {
      const applicantName = req.admin?.name || updated.user?.name || "An employee";
      const { data: approvers } = await supabase
        .from("admins")
        .select("id, name, role")
        .or("role.eq.Supreme,role.ilike.%HR%,role.ilike.%Manager%");

      if (Array.isArray(approvers)) {
        for (const approver of approvers) {
          if (String(approver.id) === String(userId)) continue;
          await createNotificationHelper({
            title: `Leave Request Updated: ${applicantName}`,
            message: `${applicantName} updated their pending ${normalizedLeaveType} leave request (${cleanStartDate} to ${cleanEndDate}).`,
            type: "leave_request",
            sender: userId,
            recipient: approver.id,
            targetTab: "leave-management",
            targetId: updated.id,
          });
        }
      }
    } catch (notifErr) {
      console.error("Error sending leave update notifications:", notifErr);
    }

    const formattedUpdated = formatLeaveRecord(updated);
    await emitLeaveRealtimeEvent({ type: "LEAVE_UPDATED", leave: formattedUpdated });

    return res.status(200).json(formattedUpdated);
  } catch (error) {
    console.error("Error in updatePendingLeave:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Delete a pending leave request (employee revoke before decision)
// @route   DELETE /api/leaves/:id
// @access  Private
export const deletePendingLeave = async (req, res) => {
  const leaveId = req.params.id;
  const userId = req.admin?.id || req.admin?._id;

  if (!userId) {
    return res.status(401).json({ message: "User not authenticated" });
  }

  try {
    const { data: existingLeave, error: fetchErr } = await supabase
      .from("leaves")
      .select("*")
      .eq("id", leaveId)
      .single();

    if (fetchErr || !existingLeave) {
      return res.status(404).json({ message: "Leave request not found" });
    }

    if (String(existingLeave.user_id) !== String(userId)) {
      return res.status(403).json({
        message: "Forbidden: You can only revoke your own leave requests.",
      });
    }

    if (existingLeave.status !== "pending") {
      return res.status(400).json({
        message:
          "Only pending leave requests can be deleted directly. Approved or rejected leaves require a revoke reason.",
      });
    }

    const { error: deleteErr } = await supabase
      .from("leaves")
      .delete()
      .eq("id", leaveId)
      .eq("user_id", userId);

    if (deleteErr) {
      throw deleteErr;
    }

    if (existingLeave.document_url && isCloudinaryReference(existingLeave.document_url)) {
      try {
        await deleteCloudinaryDocument(existingLeave.document_url);
      } catch (docErr) {
        console.error("Failed to delete Cloudinary leave document:", docErr);
      }
    }

    try {
      await supabase
        .from("notifications")
        .delete()
        .eq("target_id", String(leaveId))
        .eq("type", "leave_request");
    } catch (notifErr) {
      console.error("Failed to clean up leave notifications:", notifErr);
    }

    const formattedDeleted = formatLeaveRecord(existingLeave);
    await emitLeaveRealtimeEvent({ type: "LEAVE_DELETED", leave: formattedDeleted });

    return res.status(200).json({
      message: "Pending leave request revoked and deleted.",
      id: leaveId,
    });
  } catch (error) {
    console.error("Error in deletePendingLeave:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Revoke an approved or rejected leave request with a mandatory reason
// @route   POST /api/leaves/:id/revoke
// @access  Private
export const revokeDecidedLeave = async (req, res) => {
  const leaveId = req.params.id;
  const userId = req.admin?.id || req.admin?._id;
  const rawReason = req.body?.revokeReason ?? req.body?.reason ?? "";
  const cleanReason = String(rawReason).trim();

  if (!userId) {
    return res.status(401).json({ message: "User not authenticated" });
  }

  if (!cleanReason) {
    return res.status(400).json({
      message: "A revoke reason is required for approved or rejected leave requests.",
    });
  }

  try {
    const { data: existingLeave, error: fetchErr } = await supabase
      .from("leaves")
      .select("*")
      .eq("id", leaveId)
      .single();

    if (fetchErr || !existingLeave) {
      return res.status(404).json({ message: "Leave request not found" });
    }

    if (String(existingLeave.user_id) !== String(userId)) {
      return res.status(403).json({
        message: "Forbidden: You can only revoke your own leave requests.",
      });
    }

    if (!["approved", "rejected"].includes(existingLeave.status)) {
      return res.status(400).json({
        message:
          existingLeave.status === "revoked"
            ? "This leave request has already been revoked."
            : "Only approved or rejected leave requests can be revoked with a reason.",
      });
    }

    const { adminComment } = parseLeaveCommentMetadata(existingLeave.comment);
    const nowIso = new Date().toISOString();
    const commentPayload = JSON.stringify({
      adminComment,
      revokeReason: cleanReason,
      revokedFrom: existingLeave.status,
      revokedAt: nowIso,
    });

    const { data: updated, error: updateErr } = await supabase
      .from("leaves")
      .update({
        status: "revoked",
        comment: commentPayload,
        updated_at: nowIso,
      })
      .eq("id", leaveId)
      .eq("user_id", userId)
      .select("*, user:admins(id, name, email)")
      .single();

    if (updateErr || !updated) {
      return res.status(500).json({
        message: "Failed to revoke leave request",
        error: updateErr?.message,
      });
    }

    try {
      const applicantName = req.admin?.name || updated.user?.name || "An employee";
      const startStr = toCalendarDateString(updated.start_date);
      const endStr = toCalendarDateString(updated.end_date) || startStr;
      const priorStatusLabel = existingLeave.status;

      const { data: approvers } = await supabase
        .from("admins")
        .select("id, name, role")
        .or("role.eq.Supreme,role.ilike.%HR%,role.ilike.%Manager%");

      if (Array.isArray(approvers)) {
        for (const approver of approvers) {
          if (String(approver.id) === String(userId)) continue;
          await createNotificationHelper({
            title: `Leave Revoked: ${applicantName}`,
            message: `${applicantName} revoked their ${priorStatusLabel} ${updated.leave_type} leave (${startStr} to ${endStr}). Reason: ${cleanReason}`,
            type: "leave_revoked",
            sender: userId,
            recipient: approver.id,
            targetTab: "leave-management",
            targetId: updated.id,
          });
        }
      }
    } catch (notifErr) {
      console.error("Error sending leave revocation notifications:", notifErr);
    }

    const formattedUpdated = formatLeaveRecord(updated);
    await emitLeaveRealtimeEvent({ type: "LEAVE_UPDATED", leave: formattedUpdated });

    return res.status(200).json(formattedUpdated);
  } catch (error) {
    console.error("Error in revokeDecidedLeave:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};
