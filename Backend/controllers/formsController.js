// controllers/formsController.js
import { getFormModels } from "../models/Form.js";
import { generateExcel } from "../utils/excelExportHelper.js";

export const getFormsData = async (req, res) => {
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

    const { EliteForm, PremiumForm, ProForm } = getFormModels(db);

    const [eliteData, premiumData, proData] = await Promise.all([
      EliteForm.find().lean(),
      PremiumForm.find().lean(),
      ProForm.find().lean(),
    ]);

    const data = [
      ...(eliteData || []).map((d) => ({ ...d, category: "Elite" })),
      ...(premiumData || []).map((d) => ({ ...d, category: "Premium" })),
      ...(proData || []).map((d) => ({ ...d, category: "Pro" })),
    ];

    res.json({ data });
  } catch (error) {
    console.error("Error fetching forms data:", error);
    res.status(500).json({ message: "Error fetching forms data", error: error.message || error });
  }
};

export const exportFormsToExcel = async (req, res) => {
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

    const { EliteForm, PremiumForm, ProForm } = getFormModels(db);

    const eliteData = await EliteForm.find();
    const premiumData = await PremiumForm.find();
    const proData = await ProForm.find();

    const allFormsRaw = [
      ...eliteData.map((d) => ({ ...d.toObject(), category: "Elite" })),
      ...premiumData.map((d) => ({ ...d.toObject(), category: "Premium" })),
      ...proData.map((d) => ({ ...d.toObject(), category: "Pro" })),
    ];

    if (allFormsRaw.length === 0) {
      return res
        .status(404)
        .json({ message: "No forms data found for export" });
    }

    // Flatten the data
    const formattedData = allFormsRaw.map((form) => ({
      ...form.formData,
      category: form.category,
    }));

    // Get headers from the first flattened object
    const excelHeaders = Object.keys(formattedData[0]);

    const buffer = await generateExcel(
      `${dbName} Forms`,
      excelHeaders,
      formattedData
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="forms_${dbName}.xlsx"`
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.send(buffer);
  } catch (error) {
    console.error("Error exporting forms to Excel:", error);
    res.status(500).json({ message: "Error exporting forms to Excel", error });
  }
};
