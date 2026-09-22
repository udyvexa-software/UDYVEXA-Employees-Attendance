// controllers/recruitmentController.js
import { supabase } from "../config/supabaseClient.js";
import { generateExcel } from "../utils/excelExportHelper.js";

const CHUNK_SIZE = 768 * 1024; // 768KB

const formatRecruitmentRecord = (rec) => {
  if (!rec) return null;
  let details = {};
  if (rec.department && typeof rec.department === "string") {
    try {
      if (rec.department.trim().startsWith("{")) {
        details = JSON.parse(rec.department);
      }
    } catch (e) {
      // Not JSON, department is plain text
    }
  }

  const fullName = details.fullName || rec.title || "Applicant";
  const position = details.position || (rec.department && !rec.department.trim().startsWith("{") ? rec.department : rec.title) || "Position";
  const email = details.email || "";
  const mobile = details.mobile || "";
  const experience = details.experience || "Fresher";
  const availability = details.availability || "Immediate";
  const gender = details.gender || "Other";
  const dob = details.dob || rec.created_at || new Date().toISOString();
  const resumeName = details.resumeName || "resume.pdf";
  const resumeData = details.resumeData || "";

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
    dob,
    resumeName,
    resumeData,
    createdAt: rec.created_at || rec.createdAt,
    updatedAt: rec.updated_at || rec.updatedAt,
  };
};

// 🧾 Get all recruitments
export const getRecruitments = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("recruitments")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Fetch recruitments error:", error.message);
      return res.status(500).json({ message: "Server error", error: error.message });
    }

    const formatted = (data || []).map(formatRecruitmentRecord);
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

    const formatted = formatRecruitmentRecord(recruitment);
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ message: "Error fetching recruitment", error: error.message });
  }
};

// 💼 Create a new recruitment
export const createRecruitment = async (req, res) => {
  try {
    const {
      fullName,
      dob,
      gender,
      mobile,
      email,
      position,
      title,
      department,
      availability,
      experience,
      resumeName,
      resumeData,
      status,
    } = req.body || {};

    const candidateName = fullName || title || "New Candidate";
    const candidatePosition = position || department || "General";

    const applicantDetails = {
      fullName: candidateName,
      dob: dob || "",
      gender: gender || "",
      mobile: mobile || "",
      email: email || "",
      position: candidatePosition,
      availability: availability || "",
      experience: experience || "",
      resumeName: resumeName || "resume.pdf",
      resumeData: resumeData || "",
    };

    const payload = {
      title: candidateName,
      department: JSON.stringify(applicantDetails),
      positions: 1,
      status: status || "Pending",
    };

    const { data: created, error } = await supabase
      .from("recruitments")
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error("Create recruitment error:", error.message);
      return res.status(500).json({ message: "Error creating recruitment", error: error.message });
    }

    const formatted = formatRecruitmentRecord(created);
    res.status(201).json({
      message: "Recruitment created successfully",
      recruitment: formatted,
    });
  } catch (error) {
    console.error("Create recruitment exception:", error);
    res.status(500).json({ message: "Error creating recruitment", error: error.message });
  }
};

// ✅ Update status (Accept / Reject / Placed)
export const updateRecruitmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    const { data: record, error } = await supabase
      .from("recruitments")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error || !record) {
      return res.status(404).json({ message: "Not found or update failed" });
    }

    const formatted = formatRecruitmentRecord(record);
    res.json({ message: `Status updated to ${status}`, record: formatted });
  } catch (err) {
    res.status(500).json({ message: "Failed to update status", error: err.message });
  }
};

// 🗑️ Delete recruitment
export const deleteRecruitment = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("recruitments").delete().eq("id", id);
    if (error) {
      return res.status(500).json({ message: "Delete failed", error: error.message });
    }
    res.json({ message: "Recruitment deleted" });
  } catch (err) {
    res.status(500).json({ message: "Delete failed", error: err.message });
  }
};

// 📄 Export recruitments to Excel
export const exportRecruitmentsToExcel = async (req, res) => {
  try {
    const { data: rawRecruits, error } = await supabase
      .from("recruitments")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return res.status(500).json({ message: "Error exporting recruitments", error: error.message });
    }

    const formattedList = (rawRecruits || []).map(formatRecruitmentRecord);
    const exportData = formattedList.map((rec) => ({
      ID: rec.id,
      "Full Name": rec.fullName,
      Position: rec.position,
      Email: rec.email,
      Mobile: rec.mobile,
      Experience: rec.experience,
      Availability: rec.availability,
      Gender: rec.gender,
      "DOB": rec.dob,
      Status: rec.status,
      "Applied At": rec.createdAt,
    }));

    const headers = [
      "ID",
      "Full Name",
      "Position",
      "Email",
      "Mobile",
      "Experience",
      "Availability",
      "Gender",
      "DOB",
      "Status",
      "Applied At",
    ];
    const buffer = await generateExcel("Recruitments", headers, exportData);
    res.setHeader("Content-Disposition", 'attachment; filename="recruitments.xlsx"');
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.send(buffer);
  } catch (error) {
    console.error("Error exporting recruitments to Excel:", error);
    res.status(500).json({ message: "Error exporting recruitments to Excel", error: error.message });
  }
};
