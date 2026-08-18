import { Router } from "express";
import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addModule,
  updateModule,
  deleteModule,
  addTask,
  deleteTask,
  completeTask,
} from "../controllers/projectController.js";
import { verifyToken, requireAdmin } from "../middleware/authMiddleware.js";

const router = Router();

router.use(verifyToken); // every project route requires login

router.post("/", requireAdmin, createProject);
router.get("/", getProjects);
router.get("/:id", getProjectById);
router.put("/:id", requireAdmin, updateProject);
router.delete("/:id", requireAdmin, deleteProject);

router.post("/:id/modules", requireAdmin, addModule);
router.put("/:id/modules/:moduleId", requireAdmin, updateModule);
router.delete("/:id/modules/:moduleId", requireAdmin, deleteModule);

router.post("/:id/modules/:moduleId/tasks", requireAdmin, addTask);
router.delete("/:id/modules/:moduleId/tasks/:taskId", requireAdmin, deleteTask);

// Assigned-employee-only check happens inside the controller
router.put("/:projectId/modules/:moduleId/tasks/:taskId/complete", completeTask);

export default router;
