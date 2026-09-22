import { supabase } from "../config/supabaseClient.js";

const formatTestRecord = (t) => {
  if (!t) return null;
  return {
    _id: t.id,
    id: t.id,
    testId: t.test_id || t.testId,
    title: t.title,
    description: t.description || "",
    applicableTo: t.applicable_to || t.applicableTo || [],
    questionCount: t.question_count || t.questionCount || 30,
    durationMinutes: t.duration_minutes || t.durationMinutes || 60,
    createdAt: t.created_at || t.createdAt,
  };
};

const formatQuestionRecord = (q) => {
  if (!q) return null;
  return {
    _id: q.id,
    id: q.id,
    subject: q.subject,
    text: q.text || "",
    options: Array.isArray(q.options) ? q.options : [],
    correctAnswer: q.correct_answer || q.correctAnswer || "",
    createdAt: q.created_at || q.createdAt,
    updatedAt: q.updated_at || q.updatedAt,
  };
};

const formatResultRecord = (r) => {
  if (!r) return null;
  const userInfo = typeof r.user === "object" ? r.user : null;
  return {
    _id: r.id,
    id: r.id,
    testId: r.test_id || r.testId,
    testTitle: r.test_title || r.testTitle || "",
    userId: userInfo ? { _id: userInfo.id, id: userInfo.id, name: userInfo.name, email: userInfo.email } : r.user_id,
    userName: r.user_name || r.userName || (userInfo ? userInfo.name : ""),
    email: r.email || (userInfo ? userInfo.email : ""),
    score: r.score || 0,
    totalQuestions: r.total_questions || r.totalQuestions || 0,
    submittedAt: r.submitted_at || r.submittedAt,
    answers: r.answers || [],
    meta: r.meta || {},
    isNew: r.is_new ?? r.isNew ?? true,
    createdAt: r.created_at || r.createdAt,
  };
};

/**
 * Tests (exam metadata)
 */
export const listTests = async (req, res) => {
  try {
    const { data: tests, error } = await supabase
      .from("tests")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return res.json({ data: (tests || []).map(formatTestRecord) });
  } catch (err) {
    console.error("listTests error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const createTest = async (req, res) => {
  try {
    const payload = req.body || {};
    if (!payload.testId || !payload.title || !payload.applicableTo || !payload.applicableTo.length) {
      return res.status(400).json({ message: "testId, title and a non-empty applicableTo are required" });
    }

    const { data: existing } = await supabase
      .from("tests")
      .select("id")
      .eq("test_id", payload.testId)
      .maybeSingle();

    if (existing)
      return res.status(400).json({ message: "testId already exists" });

    const { data: created, error } = await supabase
      .from("tests")
      .insert([
        {
          test_id: payload.testId,
          title: payload.title,
          description: payload.description || "",
          applicable_to: payload.applicableTo,
          question_count: payload.questionCount || 30,
          duration_minutes: payload.durationMinutes || 60,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    return res.status(201).json({ data: formatTestRecord(created) });
  } catch (err) {
    console.error("createTest error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateTest = async (req, res) => {
  try {
    const id = req.params.id;
    const payload = req.body || {};

    const { data: updated, error } = await supabase
      .from("tests")
      .update({
        title: payload.title,
        description: payload.description,
        applicable_to: payload.applicableTo,
        question_count: payload.questionCount,
        duration_minutes: payload.durationMinutes,
      })
      .eq("id", id)
      .select()
      .single();

    if (error || !updated) return res.status(404).json({ message: "Not found" });
    return res.json({ data: formatTestRecord(updated) });
  } catch (err) {
    console.error("updateTest error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

export const deleteTest = async (req, res) => {
  try {
    const id = req.params.id;
    const { data: deleted, error } = await supabase
      .from("tests")
      .delete()
      .eq("id", id)
      .select()
      .single();

    if (error || !deleted) return res.status(404).json({ message: "Not found" });
    return res.json({ message: "Deleted", data: formatTestRecord(deleted) });
  } catch (err) {
    console.error("deleteTest error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * Questions
 */
export const getQuestions = async (req, res) => {
  try {
    const { testId } = req.query;
    if (!testId) return res.status(400).json({ message: "testId required" });

    const { data: docs, error } = await supabase
      .from("questions")
      .select("*")
      .eq("subject", testId)
      .order("created_at", { ascending: true });

    if (error) throw error;

    const questions = (docs || []).map((d) => ({
      text: d.text || "",
      options: Array.isArray(d.options) ? d.options : [],
      correctAnswer: d.correct_answer || d.correctAnswer || "",
      _id: d.id,
      id: d.id,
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

    const sanitized = qarr
      .map((q) => ({
        subject: testId,
        text: (q.text || "").trim(),
        options: Array.isArray(q.options)
          ? q.options.map((o) => (o == null ? "" : String(o)))
          : [],
        correct_answer: q.correctAnswer || q.correct_answer || "",
      }))
      .filter((q) => q.text);

    await supabase.from("questions").delete().eq("subject", testId);

    let created = [];
    if (sanitized.length) {
      const { data: inserted, error } = await supabase.from("questions").insert(sanitized).select();
      if (error) throw error;
      created = (inserted || []).map(formatQuestionRecord);
    }

    return res.status(201).json({ data: created });
  } catch (err) {
    console.error("putQuestions error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * Results
 */
export const listResults = async (req, res) => {
  try {
    const { search = "", testId = "", page = 1, pageSize = 20 } = req.query;
    const p = Math.max(1, parseInt(page, 10) || 1);
    const ps = Math.max(1, parseInt(pageSize, 10) || 20);

    let query = supabase.from("results").select("*", { count: "exact" });

    if (testId && testId.trim()) {
      query = query.eq("test_id", testId.trim());
    }
    if (search && search.trim()) {
      const term = search.trim();
      query = query.or(`user_name.ilike.%${term}%,email.ilike.%${term}%,test_title.ilike.%${term}%`);
    }

    let { data: items, count: total, error } = await query
      .order("created_at", { ascending: false })
      .range((p - 1) * ps, p * ps - 1);

    if (error) {
      console.warn("listResults order by created_at failed, attempting basic query:", error.message);
      let fallbackQuery = supabase.from("results").select("*", { count: "exact" });
      if (testId && testId.trim()) fallbackQuery = fallbackQuery.eq("test_id", testId.trim());
      const fallback = await fallbackQuery.range((p - 1) * ps, p * ps - 1);
      items = fallback.data || [];
      total = fallback.count || 0;
      error = fallback.error;
    }

    if (error) {
      console.error("listResults database error:", error.message || error);
      // Return empty items instead of throwing a 500 error
      return res.json({
        data: {
          items: [],
          total: 0,
          totalStudents: 0,
          page: p,
          pageSize: ps,
        },
      });
    }

    const formattedItems = (items || []).map(formatResultRecord);
    const totalNum = total != null ? total : formattedItems.length;

    return res.json({
      data: {
        items: formattedItems,
        total: totalNum,
        totalStudents: totalNum,
        page: p,
        pageSize: ps,
      },
    });
  } catch (err) {
    console.error("listResults error:", err);
    return res.json({
      data: {
        items: [],
        total: 0,
        totalStudents: 0,
        page: 1,
        pageSize: 20,
      },
    });
  }
};

export const getResult = async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) return res.status(400).json({ message: "id required" });

    const { data: doc, error } = await supabase
      .from("results")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !doc) return res.status(404).json({ message: "Not found" });
    return res.json({ data: formatResultRecord(doc) });
  } catch (err) {
    console.error("getResult error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * Users (Students)
 */
export const getUser = async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) return res.status(400).json({ message: "id required" });

    const { data: user, error } = await supabase
      .from("test_users")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !user) return res.status(404).json({ message: "User not found" });
    return res.json({ data: { _id: user.id, id: user.id, ...user } });
  } catch (err) {
    console.error("getUser error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};
