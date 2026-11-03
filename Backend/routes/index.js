import express from "express";
import authRoutes from "./authRoutes.js";
import attendanceRoutes from "./attendanceRoutes.js";
import adminRoutes from "./adminRoutes.js";
import collaborationRoutes from "./collaborationRoutes.js";
import recruitmentRoutes from "./recruitmentRoutes.js";
import securityRoutes from "./securityRoutes.js";
import aspireRoutes from "./aspireRoutes.js";
import formsRoutes from "./formsRoutes.js";
import internalCronRoutes from "./internalCronRoutes.js";
import scholarshipsRoutes from "./scholarshipsRoutes.js";
import taskRoutes from "./taskRoutes.js";
import dailyTaskUpdateRoutes from "./dailyTaskUpdateRoutes.js";
import roleRoutes from "./roleRoutes.js";
import holidayRoutes from "./holidayRoutes.js";
import leaveRoutes from "./leaveRoutes.js";
import notificationRoutes from "./notificationRoutes.js";
import academicPartnersRoutes from "./academicPartnersRoutes.js";
import frpRoutes from "./frpRoutes.js";

import formDataRoutes from "./formDataRoutes.js";
import studentOnboardingRoutes from "./studentOnboardingRoutes.js";

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/attendance", attendanceRoutes);
router.use("/internal", internalCronRoutes);
router.use("/forms", formsRoutes);
router.use("/form-data", formDataRoutes);
router.use("/student-onboarding", studentOnboardingRoutes);
router.use("/scholarships", scholarshipsRoutes);
router.use("/tasks", taskRoutes);
router.use("/daily-updates", dailyTaskUpdateRoutes);
router.use("/roles", roleRoutes);
router.use("/holidays", holidayRoutes);
router.use("/leaves", leaveRoutes);
router.use("/notifications", notificationRoutes);


// Admin & user control
router.use("/admin", adminRoutes);

// other modules
router.use("/collaborations", collaborationRoutes);
router.use("/recruitments", recruitmentRoutes);
router.use("/security", securityRoutes);
router.use("/aspire", aspireRoutes);
router.use("/academic-partners", academicPartnersRoutes);
router.use("/frp", frpRoutes);

export default router;
