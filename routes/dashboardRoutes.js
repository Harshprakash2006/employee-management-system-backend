import { Router } from "express";
import { getAdminDashboard, getEmployeeDashboard } from "../controllers/dashboardController.js";
import { verifyToken, requireAdmin } from "../middleware/authMiddleware.js";

const router = Router();

router.use(verifyToken);

router.get("/admin", requireAdmin, getAdminDashboard);
router.get("/employee", getEmployeeDashboard);

export default router;
