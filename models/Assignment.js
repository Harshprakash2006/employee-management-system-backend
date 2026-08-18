import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema({
  EmployeeId: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
  ProjectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
  AssignedDate: { type: Date, default: Date.now },
  Status: { type: String, enum: ["Active", "Completed"], default: "Active" },
});

export default mongoose.model("Assignment", assignmentSchema);
