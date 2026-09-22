import { supabase } from "../config/supabaseClient.js";
import { generateExcel } from "../utils/excelExportHelper.js";

const formatCollaboration = (c) => {
  if (!c) return null;
  return {
    _id: c.id,
    id: c.id,
    partnerName: c.partner_name || c.partnerName || "",
    type: c.type || "",
    details: c.details || {},
    createdAt: c.created_at || c.createdAt,
    updatedAt: c.updated_at || c.updatedAt,
    ...c.details,
  };
};

export const createCollaboration = async (req, res) => {
  try {
    const payload = req.body || {};
    const { partnerName, partner_name, type, ...rest } = payload;

    const { data: created, error } = await supabase
      .from("collaborations")
      .insert([
        {
          partner_name: partnerName || partner_name || "Partner",
          type: type || "",
          details: rest,
        },
      ])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      message: "Collaboration created successfully",
      collaboration: formatCollaboration(created),
    });
  } catch (error) {
    res.status(500).json({ message: "Error creating collaboration", error: error.message });
  }
};

export const getCollaborations = async (req, res) => {
  try {
    const { data: collaborations, error } = await supabase
      .from("collaborations")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.status(200).json((collaborations || []).map(formatCollaboration));
  } catch (error) {
    res.status(500).json({ message: "Error fetching collaborations", error: error.message });
  }
};

export const exportCollaborationsToExcel = async (req, res) => {
  try {
    const { data: collaborations, error } = await supabase.from("collaborations").select("*");
    if (error) throw error;

    const formatted = (collaborations || []).map(formatCollaboration);
    const headers = ["id", "partnerName", "type", "createdAt"];
    const buffer = await generateExcel("Collaborations", headers, formatted);

    res.setHeader("Content-Disposition", 'attachment; filename="collaborations.xlsx"');
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.send(buffer);
  } catch (error) {
    console.error("Error exporting collaborations to Excel:", error);
    res.status(500).json({ message: "Error exporting collaborations to Excel", error: error.message });
  }
};

export const deleteCollaborations = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("collaborations").delete().eq("id", id);
    if (error) throw error;
    res.json({ message: "Collaboration deleted" });
  } catch (err) {
    res.status(500).json({ message: "Delete failed", error: err.message });
  }
};
