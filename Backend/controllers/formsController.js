import { supabase } from "../config/supabaseClient.js";
import { generateExcel } from "../utils/excelExportHelper.js";

const formatForm = (f) => {
  if (!f) return null;
  return {
    _id: f.id,
    id: f.id,
    title: f.title || "Form",
    fields: f.fields || [],
    category: f.category || "General",
    formData: f.details || f.formData || {},
    createdAt: f.created_at || f.createdAt,
    updatedAt: f.updated_at || f.updatedAt,
  };
};

export const getFormsData = async (req, res) => {
  try {
    const { data: forms, error } = await supabase
      .from("forms")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.json({ data: (forms || []).map(formatForm) });
  } catch (error) {
    console.error("Error fetching forms data:", error);
    res.status(500).json({ message: "Error fetching forms data", error: error.message || error });
  }
};

export const exportFormsToExcel = async (req, res) => {
  try {
    const { dbName } = req.params;
    const { data: forms, error } = await supabase.from("forms").select("*");

    if (error || !forms || forms.length === 0) {
      return res.status(404).json({ message: "No forms data found for export" });
    }

    const formattedData = forms.map((f) => ({
      Title: f.title,
      Category: f.category || "General",
      "Created Date": new Date(f.created_at).toLocaleDateString(),
    }));

    const excelHeaders = ["Title", "Category", "Created Date"];
    const buffer = await generateExcel(`${dbName || "Forms"} Forms`, excelHeaders, formattedData);

    res.setHeader("Content-Disposition", `attachment; filename="forms_${dbName || "data"}.xlsx"`);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.send(buffer);
  } catch (error) {
    console.error("Error exporting forms to Excel:", error);
    res.status(500).json({ message: "Error exporting forms to Excel", error: error.message });
  }
};
