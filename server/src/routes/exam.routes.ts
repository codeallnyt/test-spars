import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireRole } from "../middleware/requireRole.js";
import {
  getSetup,
  saveSetup,
  unlockSetup,
  getEnrolledStudents,
  getMarks,
  getStudentMarks,
  saveStudentMarks,
  saveQuestionMarks,
} from "../controllers/exam.controller.js";
import { exportOffering, exportComponent } from "../services/export.service.js";

export const examRouter = Router();
examRouter.use(authenticate);

// CO Setup
examRouter.get("/offerings/:id/setup/:comp", asyncHandler(getSetup));
examRouter.post("/offerings/:id/setup/:comp", asyncHandler(saveSetup));
examRouter.post(
  "/offerings/:id/setup/:comp/unlock",
  requireRole(["ADMIN", "SUPER_ADMIN"]),
  asyncHandler(unlockSetup),
);

// Enrolled students
examRouter.get("/offerings/:id/enrolled", asyncHandler(getEnrolledStudents));

// Marks — all students for a component
examRouter.get("/offerings/:id/marks/:comp", asyncHandler(getMarks));

// Marks — one student
examRouter.get("/offerings/:id/marks/:comp/student/:sid", asyncHandler(getStudentMarks));
examRouter.put("/offerings/:id/marks/:comp/student/:sid", asyncHandler(saveStudentMarks));

// Marks — one question across all students (question-first mode)
examRouter.put("/offerings/:id/marks/:comp/question/:qid", asyncHandler(saveQuestionMarks));

// Export
examRouter.get("/offerings/:id/export", asyncHandler(exportOffering));
examRouter.get("/offerings/:id/export/:comp", asyncHandler(exportComponent));
