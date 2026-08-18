import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Employee from "../models/Employee.js";
import { HTTP_STATUS } from "../utils/httpStatus.js";
import { MESSAGES } from "../utils/messages.js";
import { sendSuccess, sendError } from "../utils/responseHandler.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function generateToken(employee) {
  return jwt.sign(
    { id: employee._id, role: employee.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

function setAuthCookie(res, token) {
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

// POST /auth/login
export const login = asyncHandler(async (req, res) => {
  const { EmpEmail, EmpPassword } = req.body;

  if (!EmpEmail || !EmpPassword) {
    return sendError(res, HTTP_STATUS.BAD_REQUEST, MESSAGES.VALIDATION_ERROR);
  }

  const employee = await Employee.findOne({ EmpEmail });
  if (!employee || !employee.isActive) {
    return sendError(res, HTTP_STATUS.UNAUTHORIZED, MESSAGES.LOGIN_FAILED);
  }

  const isMatch = await bcrypt.compare(EmpPassword, employee.EmpPassword);
  if (!isMatch) {
    return sendError(res, HTTP_STATUS.UNAUTHORIZED, MESSAGES.LOGIN_FAILED);
  }

  const token = generateToken(employee);
  setAuthCookie(res, token);

  return sendSuccess(res, HTTP_STATUS.OK, MESSAGES.LOGIN_SUCCESS, employee.toSafeObject());
});

// POST /auth/logout
export const logout = asyncHandler(async (req, res) => {
  res.clearCookie("token");
  return sendSuccess(res, HTTP_STATUS.OK, MESSAGES.LOGOUT_SUCCESS);
});

// GET /auth/profile
export const getProfile = asyncHandler(async (req, res) => {
  const employee = await Employee.findById(req.user.id);
  if (!employee) return sendError(res, HTTP_STATUS.NOT_FOUND, MESSAGES.NOT_FOUND);
  return sendSuccess(res, HTTP_STATUS.OK, "Profile fetched", employee.toSafeObject());
});

// PUT /auth/change-password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const employee = await Employee.findById(req.user.id);

  const isMatch = await bcrypt.compare(currentPassword, employee.EmpPassword);
  if (!isMatch) {
    return sendError(res, HTTP_STATUS.BAD_REQUEST, "Current password is incorrect");
  }

  employee.EmpPassword = await bcrypt.hash(newPassword, 10);
  await employee.save();

  return sendSuccess(res, HTTP_STATUS.OK, "Password updated successfully");
});
