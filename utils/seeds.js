// Run once: npm run seed
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import mongoose from "mongoose";
import Employee from "../models/Employee.js";

dotenv.config();

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);

  const existingAdmin = await Employee.findOne({ EmpEmail: "admin@ems.local" });
  if (!existingAdmin) {
    await Employee.create({
      EmpName: "Admin User",
      EmpEmail: "admin@ems.local",
      EmpPassword: await bcrypt.hash("admin123", 10),
      role: "admin",
    });
    console.log("Created admin: admin@ems.local / admin123");
  } else {
    console.log("Admin already exists, skipping.");
  }

  const existingEmployee = await Employee.findOne({ EmpEmail: "employee@ems.local" });
  if (!existingEmployee) {
    await Employee.create({
      EmpName: "Sample Employee",
      EmpEmail: "employee@ems.local",
      EmpPassword: await bcrypt.hash("employee123", 10),
      role: "user",
    });
    console.log("Created employee: employee@ems.local / employee123");
  } else {
    console.log("Sample employee already exists, skipping.");
  }

  await mongoose.disconnect();
  process.exit(0);
}

seed();