import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
  TaskTitle: { type: String, required: true, trim: true },
  TaskDescription: { type: String, trim: true },
  Status: { type: String, enum: ["Pending", "Completed"], default: "Pending" },
  CompletedDate: { type: Date },
});

const moduleSchema = new mongoose.Schema({
  ModuleName: { type: String, required: true, trim: true },
  ModuleDescription: { type: String, trim: true },
  EmployeeId: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
  Tasks: [taskSchema],
});

const projectSchema = new mongoose.Schema({
  ProjectTitle: { type: String, required: true, trim: true },
  ProjectDescription: { type: String, trim: true },
  ProjectTechnology: { type: String, trim: true },
  ProjectStartDate: { type: Date },
  ProjectEndDate: { type: Date },
  ProjectStatus: {
    type: String,
    enum: ["Pending", "In Progress", "Completed", "Cancelled"],
    default: "Pending",
  },
  ProjectCreated: { type: Date, default: Date.now },
  Modules: [moduleSchema],
});

// Derived progress: completed tasks / total tasks across all modules
projectSchema.methods.calculateProgress = function () {
  let total = 0;
  let completed = 0;
  for (const mod of this.Modules) {
    for (const task of mod.Tasks) {
      total += 1;
      if (task.Status === "Completed") completed += 1;
    }
  }
  return total === 0 ? 0 : Math.round((completed / total) * 100);
};

projectSchema.methods.calculateModuleProgress = function (moduleId) {
  const mod = this.Modules.id(moduleId);
  if (!mod) return 0;
  const total = mod.Tasks.length;
  const completed = mod.Tasks.filter((t) => t.Status === "Completed").length;
  return total === 0 ? 0 : Math.round((completed / total) * 100);
};

export default mongoose.model("Project", projectSchema);
