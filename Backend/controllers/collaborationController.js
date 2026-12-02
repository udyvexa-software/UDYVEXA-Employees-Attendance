import { supabase } from "../config/supabaseClient.js";
import { generateExcel } from "../utils/excelExportHelper.js";

const formatCollaboration = (c) => {
  if (!c) return null;
  const details = c.details && typeof c.details === "object" ? c.details : {};
  const partnerName = c.partner_name || c.partnerName || details.name || "";
  const collaborationType = details.collaborationType || c.type || "";
  return {
    ...details,
    _id: c.id,
    id: c.id,
    name: details.name || partnerName,
    partnerName,
    type: c.type || collaborationType,
    collaborationType,
    details,
    createdAt: c.created_at || c.createdAt,
    updatedAt: c.updated_at || c.updatedAt,
  };
};

export const createCollaboration = async (req, res) => {
  try {
    const payload = req.body || {};
    const { partnerName, partner_name, name, type, collaborationType, ...rest } = payload;
    const resolvedName = String(partnerName || partner_name || name || "").trim();
    const resolvedType = String(type || collaborationType || "").trim();

    if (!resolvedName) {
      return res.status(400).json({ message: "Partner or contact name is required" });
    }

    const safeDetails = { ...rest, name: resolvedName, collaborationType: resolvedType };
    delete safeDetails._id;
    delete safeDetails.id;

    const { data: created, error } = await supabase
      .from("collaborations")
      .insert([
        {
          partner_name: resolvedName,
          type: resolvedType,
          details: safeDetails,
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
    const exportRows = formatted.map((c) => ({
      ID: c.id,
      Name: c.name || c.partnerName || "",
      Designation: c.designation || "",
      "Company/Org": c.company || c.organization || "",
      "Collaboration Type": c.collaborationType || c.type || "",
      Email: c.email || "",
      Mobile: c.mobile || "",
      Address: c.address || "",
      Message: c.message || "",
      "Submitted At": c.createdAt || "",
    }));
    const headers = [
      "ID",
      "Name",
      "Designation",
      "Company/Org",
      "Collaboration Type",
      "Email",
      "Mobile",
      "Address",
      "Message",
      "Submitted At",
    ];
    const buffer = await generateExcel("Collaborations", headers, exportRows);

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
