import { Router } from "express";
import {
  createAssignment,
  getAssignmentsByEmployee,
  getAllAssignments,
  completeAssignment,
} from "../controllers/assignmentController.js";
import { verifyToken, requireAdmin } from "../middleware/authMiddleware.js";

const router = Router();

router.use(verifyToken);

router.post("/", requireAdmin, createAssignment);
router.get("/", requireAdmin, getAllAssignments);
router.get("/employee/:employeeId", getAssignmentsByEmployee); // self-or-admin check inside
router.put("/:id/complete", requireAdmin, completeAssignment);

export default router;