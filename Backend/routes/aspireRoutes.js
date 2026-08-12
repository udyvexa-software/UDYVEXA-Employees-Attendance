// Backend/routes/aspireRoutes.js
import express from "express";
import {
  listTests,
  createTest,
  updateTest,
  deleteTest,
  getQuestions,
  putQuestions,
  listResults,
  getResult,
  getUser,
} from "../controllers/aspireController.js";
import { verifyAuth } from "../controllers/authController.js"; // reuse your existing middleware

const router = express.Router();

// Tests
router.get("/tests", verifyAuth, listTests);
router.post("/tests", verifyAuth, createTest);
router.put("/tests/:id", verifyAuth, updateTest);
router.delete("/tests/:id", verifyAuth, deleteTest);

// Questions
router.get("/questions", verifyAuth, getQuestions); // ?testId=
router.put("/questions/:testId", verifyAuth, putQuestions);

// Results
router.get("/results", verifyAuth, listResults);
router.get("/results/:id", verifyAuth, getResult);

// Users (read-only)
router.get("/users/:id", verifyAuth, getUser);

export default router;
