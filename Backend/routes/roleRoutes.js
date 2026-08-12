import express from "express";
import {
  getRoles,
  createRole,
  updateRole,
  deleteRole,
  getAssigners
} from "../controllers/roleController.js";
import { verifyAuth } from "../controllers/authController.js";

const router = express.Router();

// Public/Protected
router.get("/", verifyAuth, getRoles);
router.post("/", verifyAuth, createRole);
router.put("/:id", verifyAuth, updateRole);
router.delete("/:id", verifyAuth, deleteRole);
router.get("/assigners", verifyAuth, getAssigners);

export default router;
