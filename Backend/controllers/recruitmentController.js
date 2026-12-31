// controllers/recruitmentController.js
import { supabase } from "../config/supabaseClient.js";
import { generateExcel } from "../utils/excelExportHelper.js";
import {
  normalizeDoj,
  normalizeEmployeeId,
  extractAdminProfileFields,
  isMissingEmployeeColumnError,
} from "../utils/adminProfileFields.js";
import { emitRecruitmentRealtimeEvent } from "../services/realtimeService.js";

const CHUNK_SIZE = 768 * 1024; // 768KB

const parseRecruitmentDetails = (rec) => {
  let details = {};
  if (rec?.department && typeof rec.department === "string") {
    try {
      if (rec.department.trim().startsWith("{")) {
        details = JSON.parse(rec.department);
      }
    } catch {
      // Not JSON, department is plain text
    }
  }
  return details;
};

const buildAdminLookupMap = async () => {
  const byEmployeeId = new Map();
  const byEmail = new Map();
  try {
    let result = await supabase
      .from("admins")
      .select("id, email, name, role, status, department, designation, employee_id, doj, permissions");

    if (isMissingEmployeeColumnError(result.error)) {
      result = await supabase
        .from("admins")
        .select("id, email, name, role, status, department, designation, permissions");
    }

    if (result.error || !Array.isArray(result.data)) {
      return { byEmployeeId, byEmail };
    }

    for (const admin of result.data) {
      const emailKey = String(admin.email || "").trim().toLowerCase();
      const { employeeId, doj } = extractAdminProfileFields(admin);
      const entry = {
        id: admin.id,
        email: admin.email || "",
        name: admin.name || "",
        role: admin.role || "",
        status: admin.status || "active",
        department: admin.department || "",
        designation: admin.designation || "",
        employeeId,
        doj,
      };
      if (employeeId) {
        byEmployeeId.set(employeeId, entry);
      }
      if (emailKey) {
        byEmail.set(emailKey, entry);
      }
    }
  } catch (err) {
    console.error("Admin lookup enrichment warning:", err.message);
  }
  return { byEmployeeId, byEmail };
};

const formatRecruitmentRecord = (
  rec,
  { includeResumeData = true, adminLookup = null } = {}
) => {
  if (!rec) return null;
  const details = parseRecruitmentDetails(rec);

  const fullName = details.fullName || rec.title || "Applicant";
  const position = details.position || (rec.department && !rec.department.trim().startsWith("{") ? rec.department : rec.title) || "Position";
  const email = details.email || "";
  const mobile = details.mobile || "";
  const experience = details.experience || "Fresher";
  const availability = details.availability || "Immediate";
  const gender = details.gender || "Other";
  const resumeData = details.resumeData || "";
  const hasResume = Boolean(resumeData);
  const resumeName = hasResume ? details.resumeName || "resume.pdf" : "";

  const manualEmployeeId = normalizeEmployeeId(details.employeeId || "");
  const emailKey = email ? String(email).trim().toLowerCase() : "";
  const adminMatch =
    (manualEmployeeId && adminLookup?.byEmployeeId?.get(manualEmployeeId)) ||
    (emailKey && adminLookup?.byEmail?.get(emailKey)) ||
    null;
  const employeeId = adminMatch?.employeeId || manualEmployeeId || "";
  const doj = normalizeDoj(rec.doj || details.doj || adminMatch?.doj || "");

  return {
    _id: rec.id,
    id: rec.id,
    title: fullName,
    department: position,
    positions: rec.positions || 1,
    status: rec.status || "Pending",
    fullName,
    position,
    email,
    mobile,
    experience,
    availability,
    gender,
    doj,
    employeeId,
    linkedAdminId: adminMatch?.id || null,
    isOnboarded: Boolean(adminMatch),
    accountEmail: adminMatch?.email || "",
    accountName: adminMatch?.name || "",
    accountStatus: adminMatch?.status || "",
    accountRole: adminMatch?.role || "",
    accountDepartment: adminMatch?.department || "",
    accountDesignation: adminMatch?.designation || "",
    resumeName,
    hasResume,
    resumeData: includeResumeData ? resumeData : "",
    createdAt: rec.created_at || rec.createdAt,
    updatedAt: rec.updated_at || rec.updatedAt,
  };
};

const enrichRecruitmentRecords = async (records, { includeResumeData = false } = {}) => {
  if (!Array.isArray(records) || records.length === 0) return [];
  const adminLookup = await buildAdminLookupMap();
  return records.map((rec) =>
    formatRecruitmentRecord(rec, { includeResumeData, adminLookup })
  );
};

const isEmployeesOnlyAdmin = (admin) =>
  Boolean(
    admin &&
      admin.role !== "Supreme" &&
      admin.permissions?.recruitments !== true &&
      admin.permissions?.["placed-employees"] === true
  );

// 🧾 Get all recruitments (supports optional ?status=Placed filter)
export const getRecruitments = async (req, res) => {
  try {
    const rawStatusFilter = typeof req.query?.status === "string" ? req.query.status.trim() : "";
    const employeesOnly = isEmployeesOnlyAdmin(req.admin);

    if (employeesOnly && rawStatusFilter && rawStatusFilter !== "All" && rawStatusFilter !== "Placed") {
      return res.status(403).json({ message: "Forbidden: Employees access is scoped to Placed records only" });
    }

    const statusFilter = employeesOnly ? "Placed" : rawStatusFilter;

    let query = supabase
      .from("recruitments")
      .select("*")
      .order("created_at", { ascending: false });

    if (statusFilter && statusFilter !== "All") {
      query = query.eq("status", statusFilter);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Fetch recruitments error:", error.message);
      return res.status(500).json({ message: "Server error", error: error.message });
    }

    const formatted = await enrichRecruitmentRecords(data || [], {
      includeResumeData: false,
    });
    res.json({ data: formatted });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// 📎 Get a single recruitment with resume
export const getRecruitmentById = async (req, res) => {
  try {
    const { data: recruitment, error } = await supabase
      .from("recruitments")
      .select("*")
      .eq("id", req.params.id)
      .single();

    if (error || !recruitment) {
      return res.status(404).json({ message: "Recruitment not found" });
    }

    if (isEmployeesOnlyAdmin(req.admin) && recruitment.status !== "Placed") {
      return res.status(403).json({ message: "Forbidden: Employees access is scoped to Placed records only" });
    }

    const [formatted] = await enrichRecruitmentRecords([recruitment], {
      includeResumeData: true,
    });
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ message: "Error fetching recruitment", error: error.message });
  }
};

const ALLOWED_RECRUITMENT_STATUSES = ["Pending", "Accepted", "Rejected", "Placed", "Open", "Closed"];
const MAX_RESUME_BASE64_LEN = 7 * 1024 * 1024; // ~5MB binary

const validateAndBuildRecruitmentData = (body = {}, existingDetails = null) => {
  const {
    fullName,
    gender,
    mobile,
    email,
    position,
    title,
    department,
    availability,
    experience,
    doj,
    employeeId,
    resumeName,
    resumeData,
  } = body;

  const candidateName = String(fullName || title || "").trim();
  const candidatePosition = String(position || department || "").trim();
  const cleanEmail = String(email || "").trim();
  const cleanMobile = String(mobile || "").trim();

  if (!candidateName) {
    return { status: 400, error: "Candidate full name is required" };
  }
  if (!cleanEmail && !cleanMobile) {
    return { status: 400, error: "Email or mobile number is required" };
  }
  if (!candidatePosition) {
    return { status: 400, error: "Position is required" };
  }

  const hasNewResume = typeof resumeData === "string" && resumeData.length > 0;
  const rawResume = hasNewResume
    ? resumeData
    : existingDetails
      ? String(existingDetails.resumeData || "")
      : "";

  if (rawResume.length > MAX_RESUME_BASE64_LEN) {
    return { status: 413, error: "Resume file exceeds maximum allowed size (5 MB)" };
  }

  if (hasNewResume && resumeName) {
    const allowedResumeExt = /\.(pdf|doc|docx|png|jpe?g|webp)$/i;
    if (!allowedResumeExt.test(String(resumeName).trim())) {
      return {
        status: 400,
        error: "Resume must be a PDF, DOC, DOCX, PNG, JPG, JPEG, or WEBP file",
      };
    }
  }

  const cleanDoj = normalizeDoj(doj);
  const resolvedEmployeeId =
    employeeId !== undefined
      ? normalizeEmployeeId(employeeId)
      : normalizeEmployeeId(existingDetails?.employeeId || "");
  const resolvedResumeName = hasNewResume
    ? String(resumeName || "resume.pdf").slice(0, 180)
    : existingDetails && rawResume
      ? String(resumeName || existingDetails.resumeName || "resume.pdf").slice(0, 180)
      : "";

  const applicantDetails = {
    fullName: candidateName,
    gender: gender || "",
    mobile: cleanMobile,
    email: cleanEmail,
    position: candidatePosition,
    availability: availability || "",
    experience: experience || "",
    doj: cleanDoj,
    employeeId: resolvedEmployeeId,
    resumeName: resolvedResumeName,
    resumeData: rawResume,
  };

  return {
    candidateName,
    cleanDoj,
    applicantDetails,
  };
};

// 💼 Create a new recruitment
export const createRecruitment = async (req, res) => {
  try {
    const built = validateAndBuildRecruitmentData(req.body);
    if (built.error) {
      return res.status(built.status).json({ message: built.error });
    }

    const { candidateName, cleanDoj, applicantDetails } = built;

    const payload = {
      title: candidateName,
      department: JSON.stringify(applicantDetails),
      positions: 1,
      status: "Pending",
    };

    let insertResult = await supabase
      .from("recruitments")
      .insert([{ ...payload, doj: cleanDoj }])
      .select()
      .single();

    if (isMissingEmployeeColumnError(insertResult.error)) {
      insertResult = await supabase
        .from("recruitments")
        .insert([payload])
        .select()
        .single();
    }

    const { data: created, error } = insertResult;

    if (error) {
      console.error("Create recruitment error:", error.message);
      return res.status(500).json({ message: "Error creating recruitment", error: error.message });
    }

    const [formatted] = await enrichRecruitmentRecords([created], {
      includeResumeData: false,
    });
    emitRecruitmentRealtimeEvent({
      type: "RECRUITMENT_CREATED",
      record: formatted,
    }).catch((e) => console.error("Realtime recruitment create emit failed:", e));

    res.status(201).json({
      message: "Recruitment created successfully",
      recruitment: formatted,
    });
  } catch (error) {
    console.error("Create recruitment exception:", error);
    res.status(500).json({ message: "Error creating recruitment", error: error.message });
  }
};

// ✏️ Update recruitment details
export const updateRecruitment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ message: "Recruitment ID is required" });
    }

    const { data: existing, error: fetchError } = await supabase
      .from("recruitments")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) {
      return res.status(500).json({ message: "Error fetching recruitment", error: fetchError.message });
    }
    if (!existing) {
      return res.status(404).json({ message: "Recruitment not found" });
    }

    if (isEmployeesOnlyAdmin(req.admin) && existing.status !== "Placed") {
      return res.status(403).json({ message: "Forbidden: Employees access is scoped to Placed records only" });
    }

    const existingDetails = parseRecruitmentDetails(existing);
    const built = validateAndBuildRecruitmentData(req.body, existingDetails);
    if (built.error) {
      return res.status(built.status).json({ message: built.error });
    }

    const { candidateName, cleanDoj, applicantDetails } = built;
    const baseUpdate = {
      title: candidateName,
      department: JSON.stringify(applicantDetails),
      updated_at: new Date().toISOString(),
    };

    let updateResult = await supabase
      .from("recruitments")
      .update({ ...baseUpdate, doj: cleanDoj })
      .eq("id", id)
      .select()
      .maybeSingle();

    if (isMissingEmployeeColumnError(updateResult.error)) {
      updateResult = await supabase
        .from("recruitments")
        .update(baseUpdate)
        .eq("id", id)
        .select()
        .maybeSingle();
    }

    const { data: updated, error: updateError } = updateResult;
    if (updateError) {
      console.error("Update recruitment error:", updateError.message);
      return res.status(500).json({ message: "Error updating recruitment", error: updateError.message });
    }
    if (!updated) {
      return res.status(404).json({ message: "Recruitment not found" });
    }

    const [formatted] = await enrichRecruitmentRecords([updated], {
      includeResumeData: false,
    });
    emitRecruitmentRealtimeEvent({
      type: "RECRUITMENT_UPDATED",
      record: formatted,
    }).catch((e) => console.error("Realtime recruitment update emit failed:", e));

    res.json({
      message: "Recruitment updated successfully",
      recruitment: formatted,
    });
  } catch (error) {
    console.error("Update recruitment exception:", error);
    res.status(500).json({ message: "Error updating recruitment", error: error.message });
  }
};

// ✅ Update status (Accept / Reject / Placed)
export const updateRecruitmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!status || !ALLOWED_RECRUITMENT_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid recruitment status" });
    }

    if (isEmployeesOnlyAdmin(req.admin)) {
      const { data: existing, error: fetchError } = await supabase
        .from("recruitments")
        .select("id, status")
        .eq("id", id)
        .maybeSingle();

      if (fetchError) {
        return res.status(500).json({ message: "Error fetching recruitment", error: fetchError.message });
      }
      if (!existing) {
        return res.status(404).json({ message: "Not found or update failed" });
      }
      if (existing.status !== "Placed") {
        return res.status(403).json({ message: "Forbidden: Employees access is scoped to Placed records only" });
      }
    }

    const { data: record, error } = await supabase
      .from("recruitments")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error || !record) {
      return res.status(404).json({ message: "Not found or update failed" });
    }

    const [formatted] = await enrichRecruitmentRecords([record], {
      includeResumeData: false,
    });
    emitRecruitmentRealtimeEvent({
      type: "RECRUITMENT_UPDATED",
      record: formatted,
    }).catch((e) => console.error("Realtime recruitment update emit failed:", e));

    res.json({ message: `Status updated to ${status}`, record: formatted });
  } catch (err) {
    res.status(500).json({ message: "Failed to update status", error: err.message });
  }
};

// 🗑️ Delete recruitment
export const deleteRecruitment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ message: "Recruitment ID is required" });
    }

    const { data: deleted, error } = await supabase
      .from("recruitments")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      return res.status(500).json({ message: "Delete failed", error: error.message });
    }
    if (!deleted) {
      return res.status(404).json({ message: "Recruitment not found" });
    }

    emitRecruitmentRealtimeEvent({
      type: "RECRUITMENT_DELETED",
      id: deleted.id,
    }).catch((e) => console.error("Realtime recruitment delete emit failed:", e));

    res.json({ message: "Recruitment deleted", id: deleted.id });
  } catch (err) {
    res.status(500).json({ message: "Delete failed", error: err.message });
  }
};

// 📄 Export recruitments to Excel (supports optional ?status=Placed filter)
export const exportRecruitmentsToExcel = async (req, res) => {
  try {
    const rawStatusFilter = typeof req.query?.status === "string" ? req.query.status.trim() : "";
    const employeesOnly = isEmployeesOnlyAdmin(req.admin);

    if (employeesOnly && rawStatusFilter && rawStatusFilter !== "All" && rawStatusFilter !== "Placed") {
      return res.status(403).json({ message: "Forbidden: Employees access is scoped to Placed records only" });
    }

    const statusFilter = employeesOnly ? "Placed" : rawStatusFilter;

    let query = supabase
      .from("recruitments")
      .select("*")
      .order("created_at", { ascending: false });

    if (statusFilter && statusFilter !== "All") {
      query = query.eq("status", statusFilter);
    }

    const { data: rawRecruits, error } = await query;

    if (error) {
      return res.status(500).json({ message: "Error exporting recruitments", error: error.message });
    }

    const formattedList = await enrichRecruitmentRecords(rawRecruits || [], {
      includeResumeData: false,
    });
    const exportData = formattedList.map((rec) => ({
      ID: rec.id,
      "Employee ID": rec.employeeId || "",
      "Full Name": rec.fullName,
      Position: rec.position,
      Email: rec.email,
      "Corporate Email": rec.accountEmail || "",
      Mobile: rec.mobile,
      Experience: rec.experience,
      Availability: rec.availability,
      Gender: rec.gender,
      "Date of Joining": rec.doj || "",
      "Resume File": rec.resumeName || "",
      Onboarding: rec.isOnboarded ? "Onboarded" : "Pending Onboarding",
      status: rec.status,
      "Applied At": rec.createdAt,
    }));

    const headers = [
      "ID",
      "Employee ID",
      "Full Name",
      "Position",
      "Email",
      "Corporate Email",
      "Mobile",
      "Experience",
      "Availability",
      "Gender",
      "Date of Joining",
      "Resume File",
      "Onboarding",
      "status",
      "Applied At",
    ];
    const fileSlug =
      statusFilter && statusFilter !== "All"
        ? `recruitments_${statusFilter.toLowerCase()}.xlsx`
        : "recruitments.xlsx";
    const buffer = await generateExcel("Recruitments", headers, exportData);
    res.setHeader("Content-Disposition", `attachment; filename="${fileSlug}"`);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.send(buffer);
  } catch (error) {
    console.error("Error exporting recruitments to Excel:", error);
    res.status(500).json({ message: "Error exporting recruitments to Excel", error: error.message });
  }
};
