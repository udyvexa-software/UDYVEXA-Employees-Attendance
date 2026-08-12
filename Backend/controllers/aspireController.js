import { getAspireModels } from "../models/aspireModels.js";
import mongoose from "mongoose";

/**
 * Tests (exam metadata)
 */
export const listTests = async (req, res) => {
  try {
    const { Test } = getAspireModels();
    const tests = await Test.find().sort({ createdAt: -1 }).lean();
    return res.json({ data: tests });
  } catch (err) {
    console.error("listTests error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const createTest = async (req, res) => {
  try {
    const { Test } = getAspireModels();
    const payload = req.body;
    // minimal validation
    if (!payload.testId || !payload.title || !payload.applicableTo || !payload.applicableTo.length) {
      return res.status(400).json({ message: "testId, title and a non-empty applicableTo are required" });
    }
    const existing = await Test.findOne({ testId: payload.testId });
    if (existing)
      return res.status(400).json({ message: "testId already exists" });

    const created = await Test.create({
      testId: payload.testId,
      title: payload.title,
      description: payload.description || "",
      applicableTo: payload.applicableTo,
      questionCount: payload.questionCount || 30,
      durationMinutes: payload.durationMinutes || 60,
    });

    return res.status(201).json({ data: created });
  } catch (err) {
    console.error("createTest error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateTest = async (req, res) => {
  try {
    const id = req.params.id;
    const { Test } = getAspireModels();
    const updated = await Test.findByIdAndUpdate(id, req.body, {
      new: true,
    }).lean();
    if (!updated) return res.status(404).json({ message: "Not found" });
    return res.json({ data: updated });
  } catch (err) {
    console.error("updateTest error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const deleteTest = async (req, res) => {
  try {
    const id = req.params.id;
    const { Test } = getAspireModels();
    const deleted = await Test.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: "Not found" });
    return res.json({ message: "Deleted", data: deleted });
  } catch (err) {
    console.error("deleteTest error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * Questions
 * - GET /questions?testId=...
 * - PUT /questions/:testId   (body: { questions: [...] })
 *
 * NOTE: This controller uses the per-question documents collection where
 * `subject === testId`. The old QuestionSet model is left intact for
 * compatibility, but the endpoints below operate on the Question model.
 */
export const getQuestions = async (req, res) => {
  try {
    const { testId } = req.query;
    if (!testId) return res.status(400).json({ message: "testId required" });

    const { Question } = getAspireModels();

    // Find all per-question documents where subject == testId
    const docs = await Question.find({ subject: testId })
      .sort({ createdAt: 1 })
      .lean();

    // Map to frontend-friendly shape
    const questions = (docs || []).map((d) => ({
      text: d.text || "",
      options: Array.isArray(d.options) ? d.options : [],
      correctAnswer: d.correctAnswer || "",
      _id: d._id, // include id in case frontend wants it
    }));

    return res.json({ data: questions });
  } catch (err) {
    console.error("getQuestions error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const putQuestions = async (req, res) => {
  try {
    const testId = req.params.testId || req.body.testId;
    if (!testId) return res.status(400).json({ message: "testId required" });
    const qarr = req.body.questions || [];
    if (!Array.isArray(qarr))
      return res.status(400).json({ message: "questions must be array" });

    const { Question } = getAspireModels();

    // sanitize incoming questions: ensure text/options/correctAnswer shape
    const sanitized = qarr
      .map((q) => ({
        subject: testId,
        text: (q.text || "").trim(),
        options: Array.isArray(q.options)
          ? q.options.map((o) => (o == null ? "" : String(o)))
          : [],
        correctAnswer: q.correctAnswer || "",
      }))
      .filter((q) => q.text); // ignore empty questions

    // Delete existing per-question docs for this test
    await Question.deleteMany({ subject: testId });

    // Insert new ones if any
    let created = [];
    if (sanitized.length) {
      created = await Question.insertMany(sanitized);
    }

    return res.status(201).json({ data: created });
  } catch (err) {
    console.error("putQuestions error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * Results
 * - GET /results?search=&testId=&page=&pageSize=
 * - GET /results/:id
 */
export const listResults = async (req, res) => {
  try {
    const { Result, User } = getAspireModels();
    const { search = "", testId = "", page = 1, pageSize = 20 } = req.query;
    const p = Math.max(1, parseInt(page, 10) || 1);
    const ps = Math.max(1, parseInt(pageSize, 10) || 20);

    const filter = {};
    if (testId) filter.testId = testId;
    if (search) {
      const regex = new RegExp(search, "i");
      
      // Find matching users first
      const users = await User.find({
        $or: [{ name: regex }, { email: regex }],
      }).select("_id");
      const userIds = users.map((u) => u._id);

      filter.$or = [
        { userName: regex },
        { email: regex },
        { testTitle: regex },
        { "meta.roll": regex },
        { userId: { $in: userIds } },
      ];
    }

    const total = await Result.countDocuments(filter);
    
    // Count total unique students matching the filter
    const studentCountAgg = await Result.aggregate([
      { $match: filter },
      {
        $group: {
          _id: { $ifNull: ["$userId", "$email"] },
        },
      },
      { $count: "count" },
    ]);
    const totalStudents = studentCountAgg.length > 0 ? studentCountAgg[0].count : 0;

    const items = await Result.find(filter)
      .populate("userId", "name email") // populate small user info
      .sort({ submittedAt: -1 })
      .skip((p - 1) * ps)
      .limit(ps)
      .lean();

    return res.json({ 
      data: { 
        items, 
        total, 
        totalStudents, 
        page: p, 
        pageSize: ps 
      } 
    });
  } catch (err) {
    console.error("listResults error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const getResult = async (req, res) => {
  try {
    const id = req.params.id;
    const { Result } = getAspireModels();
    if (!id) return res.status(400).json({ message: "id required" });
    const doc = await Result.findById(id)
      .populate("userId", "name email")
      .lean();
    if (!doc) return res.status(404).json({ message: "Not found" });
    return res.json({ data: doc });
  } catch (err) {
    console.error("getResult error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * Users
 * - GET /users/:id
 * (this is a read endpoint only — adapt if your real users are stored elsewhere)
 */
export const getUser = async (req, res) => {
  try {
    const id = req.params.id;
    const { User } = getAspireModels();
    if (!id) return res.status(400).json({ message: "id required" });
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid id" });
    }
    const user = await User.findById(id).lean();
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json({ data: user });
  } catch (err) {
    console.error("getUser error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};
