import { getDailyTaskUpdateModel } from "../models/DailyTaskUpdate.js";
import { getAdminModels } from "../models/Admin.js";
import { generateExcel } from "../utils/excelExportHelper.js";

export const createDailyUpdate = async (req, res) => {
  try {
    const DailyTaskUpdate = getDailyTaskUpdateModel();
    const { date, assignedBy, taskDetails, comments } = req.body;
    const adminId = req.admin._id;

    // Prevent duplicate entries for the same day for a normal admin
    if (req.admin.role !== "Supreme") {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      const existingUpdate = await DailyTaskUpdate.findOne({
        adminId,
        date: { $gte: startOfDay, $lte: endOfDay },
      });

      if (existingUpdate) {
        return res.status(409).json({
          message: "You have already submitted an update for this day. You can edit the existing one.",
        });
      }
    }

    const dailyUpdate = new DailyTaskUpdate({
      adminId,
      date,
      assignedBy,
      taskDetails,
      comments,
      createdBy: adminId,
    });

    await dailyUpdate.save();
    const populatedUpdate = await DailyTaskUpdate.findById(dailyUpdate._id).populate("adminId", "name");
    res.status(201).json(populatedUpdate);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getDailyUpdates = async (req, res) => {
  try {
    const DailyTaskUpdate = getDailyTaskUpdateModel();
    const adminId = req.admin._id;

    const updates = await DailyTaskUpdate.find({ adminId })
      .sort({ date: -1, createdAt: -1 })
      .populate("adminId", "name");
    res.json(updates);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllDailyUpdates = async (req, res) => {
  try {
    if (req.admin.role !== "Supreme") {
      return res.status(403).json({ message: "Not authorized" });
    }

    const DailyTaskUpdate = getDailyTaskUpdateModel();
    const { adminId, startDate, endDate } = req.query;

    let filter = {};
    if (adminId) {
      filter.adminId = adminId;
    }
    if (startDate && endDate) {
      filter.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }

    const updates = await DailyTaskUpdate.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .populate("adminId", "name");
    res.json(updates);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateDailyUpdate = async (req, res) => {
  try {
    const DailyTaskUpdate = getDailyTaskUpdateModel();
    const { id } = req.params;
    const { assignedBy, taskDetails, comments } = req.body;
    const adminId = req.admin._id;

    const update = await DailyTaskUpdate.findById(id);

    if (!update) {
      return res.status(404).json({ message: "Update not found" });
    }

    if (update.createdBy.toString() !== adminId.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    update.assignedBy = assignedBy;
    update.taskDetails = taskDetails;
    update.comments = comments;

    await update.save();
    res.json(update);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const exportDailyUpdates = async (req, res) => {
  try {
    if (req.admin.role !== "Supreme") {
      return res.status(403).json({ message: "Not authorized" });
    }

    const DailyTaskUpdate = getDailyTaskUpdateModel();
    const { adminId, startDate, endDate } = req.query;

    let filter = {};
    if (adminId) {
      filter.adminId = adminId;
    }
    if (startDate && endDate) {
      filter.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }

    const updates = await DailyTaskUpdate.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .populate("adminId", "name");

    const data = updates.map((update) => ({
      Date: new Date(update.date).toLocaleDateString(),
      Name: update.adminId.name,
      "Assigned By": update.assignedBy,
      "Task Details": update.taskDetails,
      Comments: update.comments,
    }));

    const headers = ["Date", "Name", "Assigned By", "Task Details", "Comments"];

    const excelBuffer = await generateExcel(
      "Daily Task Updates",
      headers,
      data
    );

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=daily_task_updates.xlsx"
    );
    res.send(excelBuffer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};