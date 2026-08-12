// controllers/recruitmentController.js
import { getRecruitmentModel } from "../models/Recruitment.js";
import { generateExcel } from "../utils/excelExportHelper.js";

const CHUNK_SIZE = 768 * 1024; // 768KB

// 🧾 Get all recruitments
export const getRecruitments = async (req, res) => {
  try {
    const Recruitment = getRecruitmentModel();
    const data = await Recruitment.find()
      .select("-resumeData")
      .lean()
      .sort({ createdAt: -1 });
    res.json({ data });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// 📎 Get a single recruitment with resume
export const getRecruitmentById = async (req, res) => {
  try {
    const Recruitment = getRecruitmentModel();
    const recruitment = await Recruitment.findById(req.params.id);
    if (!recruitment) {
      return res.status(404).json({ message: "Recruitment not found" });
    }
    const resume = recruitment.resumeData.join("");
    res.json({ ...recruitment.toObject(), resumeData: resume });
  } catch (error) {
    res.status(500).json({ message: "Error fetching recruitment", error });
  }
};

// 💼 Create a new recruitment
export const createRecruitment = async (req, res) => {
  try {
    const Recruitment = getRecruitmentModel();
    const { resumeData, ...rest } = req.body;

    // Chunk the resume data
    const chunks = [];
    for (let i = 0; i < resumeData.length; i += CHUNK_SIZE) {
      chunks.push(resumeData.substring(i, i + CHUNK_SIZE));
    }

    const newRecruitment = new Recruitment({
      ...rest,
      resumeData: chunks,
    });

    await newRecruitment.save();
    res
      .status(201)
      .json({
        message: "Recruitment created successfully",
        recruitment: newRecruitment,
      });
  } catch (error) {
    res.status(500).json({ message: "Error creating recruitment", error });
  }
};

// ✅ Update status (Accept / Reject / Placed)
export const updateRecruitmentStatus = async (req, res) => {
  try {
    const Recruitment = getRecruitmentModel();
    const { id } = req.params;
    const { status } = req.body;

    const record = await Recruitment.findById(id);
    if (!record) return res.status(404).json({ message: "Not found" });

    record.status = status;
    await record.save();

    res.json({ message: `Status updated to ${status}`, record });
  } catch (err) {
    res.status(500).json({ message: "Failed to update status" });
  }
};

// 🗑️ Delete recruitment
export const deleteRecruitment = async (req, res) => {
  try {
    const Recruitment = getRecruitmentModel();
    const { id } = req.params;
    await Recruitment.findByIdAndDelete(id);
    res.json({ message: "Recruitment deleted" });
  } catch (err) {
    res.status(500).json({ message: "Delete failed" });
  }
};

// 📄 Export recruitments to Excel
export const exportRecruitmentsToExcel = async (req, res) => {
  try {
    const Recruitment = getRecruitmentModel();
    const recruitments = await Recruitment.find().select("-resumeData");
    const headers = Object.keys(Recruitment.schema.paths).filter(
      (key) => !key.startsWith("_") && key !== "resumeData"
    );
    const buffer = await generateExcel("Recruitments", headers, recruitments);
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="recruitments.xlsx"'
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.send(buffer);
  } catch (error) {
    console.error("Error exporting recruitments to Excel:", error);
    res
      .status(500)
      .json({ message: "Error exporting recruitments to Excel", error });
  }
};
