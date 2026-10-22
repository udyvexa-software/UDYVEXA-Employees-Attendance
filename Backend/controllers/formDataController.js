// controllers/formDataController.js
import { supabase } from "../config/supabaseClient.js";
import { generateExcel } from "../utils/excelExportHelper.js";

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
    slot: item.demo_slot || item.slot || "Not Assigned",
    submittedAt: item.created_at || new Date(),
    _source: "book_demo",
  };
};

export const fetchBookDemoStudents = async (limit = 500, offset = 0) => {
  try {
    const { data, error } = await supabase
      .from("book_demo")
      .select("*")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error("Error fetching book_demo from Supabase:", error.message);
      return [];
    }
    return (data || []).map(normalizeFormItem);
  } catch (err) {
    console.error("Error fetching book_demo from Supabase:", err.message);
    return [];
  }
};

export const getFormData = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 500, 1000);
    const offset = parseInt(req.query.offset, 10) || 0;

    const { data: rows, count, error } = await supabase
      .from("book_demo")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    const results = (rows || []).map(normalizeFormItem);
    res.json({
      success: true,
      data: results,
      total: count !== null && count !== undefined ? count : results.length,
      totalCount: count !== null && count !== undefined ? count : results.length,
      count: count !== null && count !== undefined ? count : results.length,
    });
  } catch (error) {
    console.error("Error fetching form-data:", error);
    res.status(500).json({ message: "Error fetching form data", error: error.message });
  }
};

export const getFormDataCount = async (req, res) => {
  try {
    const { count, error } = await supabase
      .from("book_demo")
      .select("*", { count: "exact", head: true });

    if (error) throw error;
    res.json({
      success: true,
      total: count || 0,
      totalCount: count || 0,
      count: count || 0,
    });
  } catch (error) {
    console.error("Error fetching form-data count:", error);
    res.status(500).json({ message: "Error fetching count", error: error.message });
  }
};

export const updateFormData = async (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, phone, email, qualification, currentYear, slot } = req.body;

    const updatePayload = {};
    if (fullName !== undefined) updatePayload.name = fullName;
    if (phone !== undefined) updatePayload.mobile = phone;
    if (email !== undefined) updatePayload.email = email;
    if (qualification !== undefined) updatePayload.qualification = qualification;
    if (currentYear !== undefined) {
      updatePayload.current_year = currentYear;
    }
    if (slot !== undefined) {
      updatePayload.demo_slot = slot;
    }

    const { data: rows, error } = await supabase
      .from("book_demo")
      .update(updatePayload)
      .eq("id", id)
      .select();

    if (error) throw error;

    if (Array.isArray(rows) && rows.length > 0) {
      return res.json({
        message: "Student record updated successfully",
        data: normalizeFormItem(rows[0]),
      });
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

    const { data, error } = await supabase
      .from("book_demo")
      .delete()
      .eq("id", id)
      .select();

    if (error) throw error;

    if (Array.isArray(data) && data.length > 0) {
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
    const { data: rows, error } = await supabase
      .from("book_demo")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const results = (rows || []).map(normalizeFormItem);

    const formattedData = results.map((r) => ({
      "Full Name": r.fullName,
      "Mobile Number": r.phone,
      "Email": r.email,
      "Qualification": r.qualification,
      "Current Year": r.currentYear,
      "Slot": r.slot || "Not Assigned",
      "Submitted Date": new Date(r.submittedAt).toLocaleDateString(),
    }));

    const excelHeaders = [
      "Full Name",
      "Mobile Number",
      "Email",
      "Qualification",
      "Current Year",
      "Slot",
      "Submitted Date",
    ];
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

