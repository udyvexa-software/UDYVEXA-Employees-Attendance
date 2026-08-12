// controllers/formDataController.js
import { generateExcel } from "../utils/excelExportHelper.js";
import dotenv from "dotenv";

dotenv.config();

const SUPABASE_URL = process.env.SUPABASE_URL || "https://uuovnncsnvabnqapqehm.supabase.co";
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

const getSupabaseHeaders = () => ({
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  "Content-Type": "application/json",
  Prefer: "return=representation",
});

const normalizeFormItem = (item) => {
  return {
    _id: item.id,
    fullName: item.name || item.full_name || "N/A",
    phone: item.mobile || "N/A",
    email: item.email || "N/A",
    qualification: item.qualification || item.field_of_study || "N/A",
    currentYear:
      item.current_year ||
      item.currentYear ||
      item.year_of_study ||
      item.yearOfStudy ||
      item.year ||
      item.academic_year ||
      "N/A",
    state: item.state || "N/A",
    submittedAt: item.created_at || new Date(),
    _source: "book_demo",
  };
};

export const fetchBookDemoStudents = async (limit = 500, offset = 0) => {
  if (!SUPABASE_URL || !SUPABASE_KEY) return [];

  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/book_demo?select=*&order=created_at.desc&limit=${limit}&offset=${offset}`,
      {
        headers: getSupabaseHeaders(),
      }
    );
    if (res.ok) {
      const rows = await res.json();
      if (Array.isArray(rows)) {
        return rows.map(normalizeFormItem);
      }
    } else {
      console.error("Failed to fetch book_demo:", res.status, await res.text());
    }
  } catch (err) {
    console.error("Error fetching book_demo from Supabase:", err.message);
  }
  return [];
};

export const getFormData = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 500, 1000);
    const offset = parseInt(req.query.offset, 10) || 0;
    const results = await fetchBookDemoStudents(limit, offset);
    res.json({ success: true, data: results });
  } catch (error) {
    console.error("Error fetching form-data:", error);
    res.status(500).json({ message: "Error fetching form data", error: error.message });
  }
};

export const updateFormData = async (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, phone, email, qualification, currentYear, state } = req.body;

    const updatePayload = {};
    if (fullName !== undefined) updatePayload.name = fullName;
    if (phone !== undefined) updatePayload.mobile = phone;
    if (email !== undefined) updatePayload.email = email;
    if (qualification !== undefined) updatePayload.qualification = qualification;
    if (currentYear !== undefined) {
      updatePayload.current_year = currentYear;
      updatePayload.year_of_study = currentYear;
    }
    if (state !== undefined) updatePayload.state = state;

    const resSup = await fetch(`${SUPABASE_URL}/rest/v1/book_demo?id=eq.${id}`, {
      method: "PATCH",
      headers: getSupabaseHeaders(),
      body: JSON.stringify(updatePayload),
    });

    if (resSup.ok) {
      const rows = await resSup.json();
      if (Array.isArray(rows) && rows.length > 0) {
        return res.json({
          message: "Student record updated successfully",
          data: normalizeFormItem(rows[0]),
        });
      }
    }

    res.status(404).json({ message: "Student record not found in book_demo" });
  } catch (error) {
    console.error("Error updating book_demo record:", error);
    res.status(500).json({ message: "Failed to update student record", error: error.message });
  }
};

export const deleteFormData = async (req, res) => {
  try {
    const { id } = req.params;

    const resSup = await fetch(`${SUPABASE_URL}/rest/v1/book_demo?id=eq.${id}`, {
      method: "DELETE",
      headers: getSupabaseHeaders(),
    });

    if (resSup.ok) {
      return res.json({ message: "Student record deleted successfully" });
    }

    res.status(404).json({ message: "Student record not found in book_demo" });
  } catch (error) {
    console.error("Error deleting book_demo record:", error);
    res.status(500).json({ message: "Failed to delete student record", error: error.message });
  }
};

export const exportFormDataToExcel = async (req, res) => {
  try {
    const results = await fetchBookDemoStudents();

    const formattedData = results.map((r) => ({
      "Full Name": r.fullName,
      "Mobile Number": r.phone,
      "Email": r.email,
      "Qualification": r.qualification,
      "State": r.state,
      "Submitted Date": new Date(r.submittedAt).toLocaleDateString(),
    }));

    const excelHeaders = ["Full Name", "Mobile Number", "Email", "Qualification", "State", "Submitted Date"];
    const buffer = await generateExcel("Students", excelHeaders, formattedData);

    res.setHeader("Content-Disposition", 'attachment; filename="students_book_demo.xlsx"');
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.send(buffer);
  } catch (error) {
    console.error("Error exporting book_demo data:", error);
    res.status(500).json({ message: "Failed to export student data", error: error.message });
  }
};
