import bcrypt from "bcryptjs";
import Employee from "../models/Employee.js";
import { HTTP_STATUS } from "../utils/httpStatus.js";
import { MESSAGES } from "../utils/messages.js";
import { sendSuccess, sendError } from "../utils/responseHandler.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// POST /employees - admin only
export const createEmployee = asyncHandler(async (req, res) => {
  const { EmpName, EmpEmail, EmpPassword, EmpDOB, role } = req.body;

  if (!EmpName || !EmpEmail || !EmpPassword) {
    return sendError(res, HTTP_STATUS.BAD_REQUEST, MESSAGES.VALIDATION_ERROR);
  }

  const existing = await Employee.findOne({ EmpEmail });
  if (existing) {
    return sendError(res, HTTP_STATUS.CONFLICT, MESSAGES.DUPLICATE_EMAIL);
  }

  const hash = await bcrypt.hash(EmpPassword, 10);
  const employee = await Employee.create({
    EmpName,
    EmpEmail,
    EmpPassword: hash,
    EmpDOB,
    role: role === "admin" ? "admin" : "user",
  });

  return sendSuccess(res, HTTP_STATUS.CREATED, MESSAGES.EMPLOYEE_CREATED, employee.toSafeObject());
});

// GET /employees - admin only
export const getEmployees = asyncHandler(async (req, res) => {
  const employees = await Employee.find().select("-EmpPassword").sort({ EmpName: 1 });
  return sendSuccess(res, HTTP_STATUS.OK, "Employees fetched", employees);
});

// GET /employees/:id - admin only
export const getEmployeeById = asyncHandler(async (req, res) => {
  const employee = await Employee.findById(req.params.id).select("-EmpPassword");
  if (!employee) return sendError(res, HTTP_STATUS.NOT_FOUND, MESSAGES.NOT_FOUND);
  return sendSuccess(res, HTTP_STATUS.OK, "Employee fetched", employee);
});

// PUT /employees/:id - admin only
export const updateEmployee = asyncHandler(async (req, res) => {
  const { EmpName, EmpEmail, EmpDOB, isActive, role, EmpPassword } = req.body;

  const employee = await Employee.findById(req.params.id);
  if (!employee) return sendError(res, HTTP_STATUS.NOT_FOUND, MESSAGES.NOT_FOUND);

  if (EmpName !== undefined) employee.EmpName = EmpName;
  if (EmpEmail !== undefined) employee.EmpEmail = EmpEmail;
  if (EmpDOB !== undefined) employee.EmpDOB = EmpDOB;
  if (isActive !== undefined) employee.isActive = isActive;
  if (role !== undefined) employee.role = role;
  if (EmpPassword) employee.EmpPassword = await bcrypt.hash(EmpPassword, 10);

  await employee.save();
  return sendSuccess(res, HTTP_STATUS.OK, MESSAGES.EMPLOYEE_UPDATED, employee.toSafeObject());
});

// DELETE /employees/:id - admin only
export const deleteEmployee = asyncHandler(async (req, res) => {
  const employee = await Employee.findByIdAndDelete(req.params.id);
  if (!employee) return sendError(res, HTTP_STATUS.NOT_FOUND, MESSAGES.NOT_FOUND);
  return sendSuccess(res, HTTP_STATUS.OK, MESSAGES.EMPLOYEE_DELETED);
});