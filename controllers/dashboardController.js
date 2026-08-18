import Employee from "../models/Employee.js";
import Project from "../models/Project.js";
import Assignment from "../models/Assignment.js";
import { HTTP_STATUS } from "../utils/httpStatus.js";
import { sendSuccess } from "../utils/responseHandler.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// GET /dashboard/admin - admin only
export const getAdminDashboard = asyncHandler(async (req, res) => {
  const [totalEmployees, activeEmployees, projects, activeAssignments] = await Promise.all([
    Employee.countDocuments(),
    Employee.countDocuments({ isActive: true }),
    Project.find(),
    Assignment.countDocuments({ Status: "Active" }),
  ]);

  const projectsByStatus = projects.reduce((acc, p) => {
    acc[p.ProjectStatus] = (acc[p.ProjectStatus] || 0) + 1;
    return acc;
  }, {});

  const projectProgress = projects.map((p) => ({
    id: p._id,
    title: p.ProjectTitle,
    status: p.ProjectStatus,
    progress: p.calculateProgress(),
  }));

  return sendSuccess(res, HTTP_STATUS.OK, "Admin dashboard fetched", {
    totalEmployees,
    activeEmployees,
    totalProjects: projects.length,
    projectsByStatus,
    employeesAssigned: activeAssignments,
    projectProgress,
  });
});

// GET /dashboard/employee - authenticated employee
export const getEmployeeDashboard = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findOne({ EmployeeId: req.user.id, Status: "Active" }).populate("ProjectId");

  if (!assignment) {
    return sendSuccess(res, HTTP_STATUS.OK, "No active project", { project: null });
  }

  const project = assignment.ProjectId;
  const myModules = project.Modules.filter((m) => m.EmployeeId.toString() === req.user.id);

  const taskCounts = myModules.reduce(
    (acc, m) => {
      m.Tasks.forEach((t) => (t.Status === "Completed" ? acc.completed++ : acc.pending++));
      return acc;
    },
    { completed: 0, pending: 0 }
  );

  return sendSuccess(res, HTTP_STATUS.OK, "Employee dashboard fetched", {
    project: {
      id: project._id,
      title: project.ProjectTitle,
      status: project.ProjectStatus,
      endDate: project.ProjectEndDate,
      progress: project.calculateProgress(),
    },
    myModules: myModules.map((m) => ({
      id: m._id,
      name: m.ModuleName,
      progress: project.calculateModuleProgress(m._id),
      tasks: m.Tasks,
    })),
    taskCounts,
  });
});
