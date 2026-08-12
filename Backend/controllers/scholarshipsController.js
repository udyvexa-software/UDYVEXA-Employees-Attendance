// controllers/scholarshipsController.js
import { getScholarshipModel } from "../models/Scholarship.js";
import { generateExcel } from "../utils/excelExportHelper.js";

export const getScholarshipsData = async (req, res) => {
  try {
    const { dbName } = req.params;
    let db;
    if (dbName === "dreamcollege") {
      db = "DreamCollegeDataBase";
    } else if (dbName === "institutes") {
      db = "InstitutesDataBase";
    } else {
      return res.status(400).json({ message: "Invalid database name" });
    }

    const ScholarshipForm = getScholarshipModel(db);

    const data = await ScholarshipForm.find();

    res.json({ data });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching scholarships data", error });
  }
};

export const exportScholarshipsToExcel = async (req, res) => {
  try {
    const { dbName } = req.params;
    let db;

    if (dbName === "dreamcollege") {
      db = "DreamCollegeDataBase";
    } else if (dbName === "institutes") {
      db = "InstitutesDataBase";
    } else {
      return res.status(400).json({ message: "Invalid database name" });
    }

    const ScholarshipForm = getScholarshipModel(db);
    const allScholarships = await ScholarshipForm.find();

    if (allScholarships.length === 0) {
      return res
        .status(404)
        .json({ message: "No scholarship data found for export" });
    }

    // ✅ Extract ONLY formData fields
    const formattedData = allScholarships.map((item) => ({
      ...item.toObject().formData,
    }));

    // ✅ Excel headers based on formData keys
    const excelHeaders = Object.keys(formattedData[0]);

    // ✅ Generate Excel file
    const buffer = await generateExcel(
      `${dbName} Scholarships`,
      excelHeaders,
      formattedData
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="scholarships_${dbName}.xlsx"`
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.send(buffer);
  } catch (error) {
    console.error("Error exporting scholarships to Excel:", error);
    res
      .status(500)
      .json({ message: "Error exporting scholarships to Excel", error });
  }
};
