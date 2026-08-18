import Assignment from "../models/Assignment.js";
import Project from "../models/Project.js";
import { HTTP_STATUS } from "../utils/httpStatus.js";
import { MESSAGES } from "../utils/messages.js";
import { sendSuccess, sendError } from "../utils/responseHandler.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// POST /assignments - admin only
export const createAssignment = asyncHandler(async (req, res) => {
  const { EmployeeId, ProjectId } = req.body;

  if (!EmployeeId || !ProjectId) {
    return sendError(res, HTTP_STATUS.BAD_REQUEST, MESSAGES.VALIDATION_ERROR);
  }

  // Core business rule: an employee can have only one active project assignment at a time
  const activeAssignment = await Assignment.findOne({ EmployeeId, Status: "Active" });
  if (activeAssignment) {
    return sendError(res, HTTP_STATUS.CONFLICT, MESSAGES.ASSIGNMENT_REJECTED);
  }

  const assignment = await Assignment.create({ EmployeeId, ProjectId });
  return sendSuccess(res, HTTP_STATUS.CREATED, MESSAGES.ASSIGNMENT_CREATED, assignment);
});

// GET /assignments/employee/:employeeId - admin or the employee themself
export const getAssignmentsByEmployee = asyncHandler(async (req, res) => {
  const { employeeId } = req.params;

  // Employees may only view their own assignments; admins can view anyone's
  if (req.user.role !== "admin" && req.user.id !== employeeId) {
    return sendError(res, HTTP_STATUS.FORBIDDEN, MESSAGES.FORBIDDEN);
  }

  const assignments = await Assignment.find({ EmployeeId: employeeId }).populate("ProjectId");
  return sendSuccess(res, HTTP_STATUS.OK, "Assignments fetched", assignments);
});

// GET /assignments - admin only, all assignments
export const getAllAssignments = asyncHandler(async (req, res) => {
  const assignments = await Assignment.find()
    .populate("EmployeeId", "EmpName EmpEmail")
    .populate("ProjectId", "ProjectTitle ProjectStatus")
    .sort({ AssignedDate: -1 });
  return sendSuccess(res, HTTP_STATUS.OK, "Assignments fetched", assignments);
});

// PUT /assignments/:id/complete - admin only, frees the employee up for a new project
export const completeAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) return sendError(res, HTTP_STATUS.NOT_FOUND, MESSAGES.NOT_FOUND);

  assignment.Status = "Completed";
  await assignment.save();

  return sendSuccess(res, HTTP_STATUS.OK, MESSAGES.ASSIGNMENT_COMPLETED, assignment);
});
