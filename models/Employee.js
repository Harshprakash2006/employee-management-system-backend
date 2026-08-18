import mongoose from "mongoose";

const employeeSchema = new mongoose.Schema({
  EmpName: { type: String, required: true, trim: true },
  EmpEmail: { type: String, required: true, unique: true, lowercase: true, trim: true },
  EmpPassword: { type: String, required: true }, // stored as bcrypt hash
  EmpDOB: { type: Date },
  EmpReg: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true },
  role: { type: String, enum: ["admin", "user"], default: "user" },
});

// Never leak the password hash in API responses
employeeSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.EmpPassword;
  return obj;
};

export default mongoose.model("Employee", employeeSchema);
