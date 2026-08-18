import Project from "../models/Project.js";
import { HTTP_STATUS } from "../utils/httpStatus.js";
import { MESSAGES } from "../utils/messages.js";
import { sendSuccess, sendError } from "../utils/responseHandler.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function withProgress(project) {
  const obj = project.toObject();
  obj.ProjectProgress = project.calculateProgress();
  obj.Modules = obj.Modules.map((mod, i) => ({
    ...mod,
    ModuleProgress: project.calculateModuleProgress(project.Modules[i]._id),
  }));
  return obj;
}

// POST /projects - admin only
export const createProject = asyncHandler(async (req, res) => {
  const { ProjectTitle, ProjectDescription, ProjectTechnology, ProjectStartDate, ProjectEndDate, Modules } = req.body;

  if (!ProjectTitle) {
    return sendError(res, HTTP_STATUS.BAD_REQUEST, MESSAGES.VALIDATION_ERROR);
  }

  const project = await Project.create({
    ProjectTitle,
    ProjectDescription,
    ProjectTechnology,
    ProjectStartDate,
    ProjectEndDate,
    Modules: Modules || [],
  });

  return sendSuccess(res, HTTP_STATUS.CREATED, MESSAGES.PROJECT_CREATED, withProgress(project));
});

// GET /projects - authenticated (admin sees all, employees see all too per spec)
export const getProjects = asyncHandler(async (req, res) => {
  const projects = await Project.find().populate("Modules.EmployeeId", "EmpName EmpEmail").sort({ ProjectCreated: -1 });
  return sendSuccess(res, HTTP_STATUS.OK, "Projects fetched", projects.map(withProgress));
});

// GET /projects/:id - authenticated
export const getProjectById = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id).populate("Modules.EmployeeId", "EmpName EmpEmail");
  if (!project) return sendError(res, HTTP_STATUS.NOT_FOUND, MESSAGES.NOT_FOUND);
  return sendSuccess(res, HTTP_STATUS.OK, "Project fetched", withProgress(project));
});

// PUT /projects/:id - admin only
export const updateProject = asyncHandler(async (req, res) => {
  const { ProjectTitle, ProjectDescription, ProjectTechnology, ProjectStartDate, ProjectEndDate, ProjectStatus } = req.body;

  const project = await Project.findById(req.params.id);
  if (!project) return sendError(res, HTTP_STATUS.NOT_FOUND, MESSAGES.NOT_FOUND);

  if (ProjectTitle !== undefined) project.ProjectTitle = ProjectTitle;
  if (ProjectDescription !== undefined) project.ProjectDescription = ProjectDescription;
  if (ProjectTechnology !== undefined) project.ProjectTechnology = ProjectTechnology;
  if (ProjectStartDate !== undefined) project.ProjectStartDate = ProjectStartDate;
  if (ProjectEndDate !== undefined) project.ProjectEndDate = ProjectEndDate;
  if (ProjectStatus !== undefined) project.ProjectStatus = ProjectStatus;

  await project.save();
  return sendSuccess(res, HTTP_STATUS.OK, MESSAGES.PROJECT_UPDATED, withProgress(project));
});

// DELETE /projects/:id - admin only
export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findByIdAndDelete(req.params.id);
  if (!project) return sendError(res, HTTP_STATUS.NOT_FOUND, MESSAGES.NOT_FOUND);
  return sendSuccess(res, HTTP_STATUS.OK, MESSAGES.PROJECT_DELETED);
});

// POST /projects/:id/modules - admin only
export const addModule = asyncHandler(async (req, res) => {
  const { ModuleName, ModuleDescription, EmployeeId } = req.body;

  const project = await Project.findById(req.params.id);
  if (!project) return sendError(res, HTTP_STATUS.NOT_FOUND, MESSAGES.NOT_FOUND);

  project.Modules.push({ ModuleName, ModuleDescription, EmployeeId, Tasks: [] });
  await project.save();

  return sendSuccess(res, HTTP_STATUS.CREATED, "Module added", withProgress(project));
});

// PUT /projects/:id/modules/:moduleId - admin only
export const updateModule = asyncHandler(async (req, res) => {
  const { ModuleName, ModuleDescription, EmployeeId } = req.body;

  const project = await Project.findById(req.params.id);
  if (!project) return sendError(res, HTTP_STATUS.NOT_FOUND, MESSAGES.NOT_FOUND);

  const mod = project.Modules.id(req.params.moduleId);
  if (!mod) return sendError(res, HTTP_STATUS.NOT_FOUND, "Module not found");

  if (ModuleName !== undefined) mod.ModuleName = ModuleName;
  if (ModuleDescription !== undefined) mod.ModuleDescription = ModuleDescription;
  if (EmployeeId !== undefined) mod.EmployeeId = EmployeeId;

  await project.save();
  return sendSuccess(res, HTTP_STATUS.OK, "Module updated", withProgress(project));
});

// DELETE /projects/:id/modules/:moduleId - admin only
export const deleteModule = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) return sendError(res, HTTP_STATUS.NOT_FOUND, MESSAGES.NOT_FOUND);

  project.Modules.id(req.params.moduleId)?.deleteOne();
  await project.save();

  return sendSuccess(res, HTTP_STATUS.OK, "Module removed", withProgress(project));
});

// POST /projects/:id/modules/:moduleId/tasks - admin only
export const addTask = asyncHandler(async (req, res) => {
  const { TaskTitle, TaskDescription } = req.body;

  const project = await Project.findById(req.params.id);
  if (!project) return sendError(res, HTTP_STATUS.NOT_FOUND, MESSAGES.NOT_FOUND);

  const mod = project.Modules.id(req.params.moduleId);
  if (!mod) return sendError(res, HTTP_STATUS.NOT_FOUND, "Module not found");

  mod.Tasks.push({ TaskTitle, TaskDescription, Status: "Pending" });
  await project.save();

  return sendSuccess(res, HTTP_STATUS.CREATED, "Task added", withProgress(project));
});

// DELETE /projects/:id/modules/:moduleId/tasks/:taskId - admin only
export const deleteTask = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) return sendError(res, HTTP_STATUS.NOT_FOUND, MESSAGES.NOT_FOUND);

  const mod = project.Modules.id(req.params.moduleId);
  if (!mod) return sendError(res, HTTP_STATUS.NOT_FOUND, "Module not found");

  mod.Tasks.id(req.params.taskId)?.deleteOne();
  await project.save();

  return sendSuccess(res, HTTP_STATUS.OK, "Task removed", withProgress(project));
});

// PUT /projects/:projectId/modules/:moduleId/tasks/:taskId/complete - assigned employee only
export const completeTask = asyncHandler(async (req, res) => {
  const { projectId, moduleId, taskId } = req.params;

  const project = await Project.findById(projectId);
  if (!project) return sendError(res, HTTP_STATUS.NOT_FOUND, MESSAGES.NOT_FOUND);

  const mod = project.Modules.id(moduleId);
  if (!mod) return sendError(res, HTTP_STATUS.NOT_FOUND, "Module not found");

  // Only the employee assigned to this module may complete its tasks (admins excluded on purpose,
  // per spec: "Only the employee assigned to the module should be allowed to mark its tasks completed")
  if (mod.EmployeeId.toString() !== req.user.id) {
    return sendError(res, HTTP_STATUS.FORBIDDEN, MESSAGES.TASK_FORBIDDEN);
  }

  const task = mod.Tasks.id(taskId);
  if (!task) return sendError(res, HTTP_STATUS.NOT_FOUND, "Task not found");

  const { status } = req.body; // "Completed" or "Pending" (allow un-completing)
  task.Status = status === "Pending" ? "Pending" : "Completed";
  task.CompletedDate = task.Status === "Completed" ? new Date() : undefined;

  await project.save();
  return sendSuccess(res, HTTP_STATUS.OK, MESSAGES.TASK_UPDATED, withProgress(project));
});
