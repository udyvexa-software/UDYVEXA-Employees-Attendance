import mongoose from "mongoose";

/**
 * Returns models bound to the global aspiretTest connection.
 * If connection or models don't exist it creates them.
 */
export function getAspireModels() {
  const conn = global.dbConnections && global.dbConnections.aspireTest;
  if (!conn) {
    throw new Error(
      "AspireTest DB connection not found (global.dbConnections.aspireTest)"
    );
  }

  // Tests schema (exam metadata)
  if (!conn.models.Test) {
    const TestSchema = new mongoose.Schema({
      testId: { type: String, required: true, unique: true }, // e.g. "chem-1"
      title: { type: String, required: true },
      description: { type: String, default: "" },
      applicableTo: [{ type: String, required: true }],
      questionCount: { type: Number, default: 30 },
      durationMinutes: { type: Number, default: 60 },
      createdAt: { type: Date, default: Date.now },
    });
    conn.model("Test", TestSchema);
  }

  // Questions schema (per test) - kept for compatibility (QuestionSet)
  if (!conn.models.QuestionSet) {
    const OptionSchema = new mongoose.Schema(
      {
        text: String,
      },
      { _id: false }
    );

    const QuestionSchema = new mongoose.Schema({
      testId: { type: String, required: true, index: true },
      // We'll store all questions for the test in an array under this doc
      questions: [
        {
          text: { type: String },
          options: [{ type: String }],
          correctAnswer: { type: String },
        },
      ],
      updatedAt: { type: Date, default: Date.now },
    });
    conn.model("QuestionSet", QuestionSchema);
  }

  // --- NEW: per-question document model (matches your real DB) ---
  // Each question is its own document with `subject: testId`
  if (!conn.models.Question) {
    const PerQuestionSchema = new mongoose.Schema(
      {
        subject: { type: String, required: true, index: true }, // maps to testId
        text: { type: String, default: "" },
        options: [{ type: String }],
        correctAnswer: { type: String, default: "" },
      },
      { timestamps: true }
    );
    conn.model("Question", PerQuestionSchema);
  }

  // Results schema (student results)
  if (!conn.models.Result) {
    const AnswerSchema = new mongoose.Schema(
      {
        questionId: { type: String }, // optional
        questionText: String,
        selectedAnswer: String,
        correctAnswer: String,
        isCorrect: Boolean,
      },
      { _id: false }
    );

    const ResultSchema = new mongoose.Schema(
      {
        testId: { type: String, required: true },
        testTitle: { type: String },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // optional
        userName: { type: String }, // denormalized name/email
        email: { type: String },
        score: { type: Number, default: 0 },
        totalQuestions: { type: Number, default: 0 },
        submittedAt: { type: Date, default: Date.now },
        answers: [AnswerSchema],
        meta: { type: Object, default: {} },
        isNew: { type: Boolean, default: true }, 
      },
      { timestamps: true }
    );

    conn.model("Result", ResultSchema);
  }

  // User (student/admin) small read model (if you have a different users collection adapt accordingly)
  if (!conn.models.User) {
    const UserSchema = new mongoose.Schema({
      name: String,
      email: String,
      role: String,
      meta: { type: Object, default: {} },
      createdAt: { type: Date, default: Date.now },
    });
    conn.model("User", UserSchema);
  }

  return {
    Test: conn.model("Test"),
    QuestionSet: conn.model("QuestionSet"),
    Question: conn.model("Question"), // per-question documents
    Result: conn.model("Result"),
    User: conn.model("User"),
  };
}
