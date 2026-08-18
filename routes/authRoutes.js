import { Router } from "express";
import { login, logout, getProfile, changePassword } from "../controllers/authController.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/login", login);
router.post("/logout", verifyToken, logout);
router.get("/profile", verifyToken, getProfile);
router.put("/change-password", verifyToken, changePassword);

export default router;