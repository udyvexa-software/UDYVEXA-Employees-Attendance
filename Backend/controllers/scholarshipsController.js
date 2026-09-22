// controllers/scholarshipsController.js
import { supabase } from "../config/supabaseClient.js";
import { generateExcel } from "../utils/excelExportHelper.js";

const formatScholarshipRecord = (item) => {
  if (!item) return null;
  const formData = item.details?.formData || item.form_data || item.details || {
    name: item.title || "",
    number: item.phone || item.number || "",
    email: item.email || "",
    education: item.education || "",
    city: item.city || "",
    enquiry: item.description || item.enquiry || "",
    submittedAt: item.created_at || item.submittedAt
  };
  return {
    _id: item.id,
    id: item.id,
    title: item.title,
    amount: item.amount,
    description: item.description,
    formData,
    createdAt: item.created_at || item.createdAt,
    updatedAt: item.updated_at || item.updatedAt,
  };
};

export const getScholarshipsData = async (req, res) => {
  try {
    const { dbName } = req.params;
    if (dbName !== "dreamcollege" && dbName !== "institutes") {
      return res.status(400).json({ message: "Invalid database name" });
    }

    const { data: scholarships, error } = await supabase
      .from("scholarships")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Fetch scholarships error:", error.message);
      return res.status(500).json({ message: "Error fetching scholarships data", error: error.message });
    }

    const data = (scholarships || []).map(formatScholarshipRecord);
    res.json({ data });
  } catch (error) {
    res.status(500).json({ message: "Error fetching scholarships data", error: error.message });
  }
};

export const exportScholarshipsToExcel = async (req, res) => {
  try {
    const { dbName } = req.params;
    if (dbName !== "dreamcollege" && dbName !== "institutes") {
      return res.status(400).json({ message: "Invalid database name" });
    }

    const { data: allScholarships, error } = await supabase
      .from("scholarships")
      .select("*");

    if (error || !allScholarships || allScholarships.length === 0) {
      return res.status(404).json({ message: "No scholarship data found for export" });
    }

    const formattedData = allScholarships.map((item) => {
      const rec = formatScholarshipRecord(item);
      return rec.formData;
    });

    const excelHeaders = Object.keys(formattedData[0] || { name: "", email: "" });

    const buffer = await generateExcel(
      `${dbName} Scholarships`,
      excelHeaders,
      formattedData
    );

    res.setHeader("Content-Disposition", `attachment; filename="scholarships_${dbName}.xlsx"`);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.send(buffer);
  } catch (error) {
    console.error("Error exporting scholarships to Excel:", error);
    res.status(500).json({ message: "Error exporting scholarships to Excel", error: error.message });
  }
};
