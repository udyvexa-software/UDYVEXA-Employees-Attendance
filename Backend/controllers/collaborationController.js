// controllers/collaborationController.js
import { getCollaborationModel } from "../models/Collaboration.js";
import { generateExcel } from "../utils/excelExportHelper.js";

export const createCollaboration = async (req, res) => {
  try {
    const Collaboration = getCollaborationModel();
    const newCollaboration = new Collaboration(req.body);
    await newCollaboration.save();
    res.status(201).json({
      message: "Collaboration created successfully",
      collaboration: newCollaboration,
    });
  } catch (error) {
    res.status(500).json({ message: "Error creating collaboration", error });
  }
};

export const getCollaborations = async (req, res) => {
  try {
    const Collaboration = getCollaborationModel();
    const collaborations = await Collaboration.find();
    res.status(200).json(collaborations);
  } catch (error) {
    res.status(500).json({ message: "Error fetching collaborations", error });
  }
};

export const exportCollaborationsToExcel = async (req, res) => {
  try {
    const Collaboration = getCollaborationModel();
    const collaborations = await Collaboration.find();
    const headers = Object.keys(Collaboration.schema.paths).filter(
      (key) => !key.startsWith("_")
    );
    const buffer = await generateExcel(
      "Collaborations",
      headers,
      collaborations
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="collaborations.xlsx"'
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.send(buffer);
  } catch (error) {
    console.error("Error exporting collaborations to Excel:", error);
    res
      .status(500)
      .json({ message: "Error exporting collaborations to Excel", error });
  }
};

export const deleteCollaborations = async (req, res) => {
  try {
    const Collaboration = getCollaborationModel();
    const { id } = req.params;
    await Collaboration.findByIdAndDelete(id);
    res.json({ message: "Collaboration deleted" });
  } catch (err) {
    res.status(500).json({ message: "Delete failed" });
  }
};
