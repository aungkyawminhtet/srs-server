require("dotenv").config();
import { DbConnect } from "./dbConnect";
import User from "../models/user";
const { encode } = require("./helper");

export const seedDatabase = async () => {
  try {
    await DbConnect();

    // Seed default Admin (admin@gmail.com / admin123) and Student accounts only.
    // Programs, Subjects, and Tutors are managed directly from the Admin Dashboard.
    const adminEmail = "admin@gmail.com";
    const adminUser = await User.findOne({ email: adminEmail });
    if (!adminUser) {
      await new User({
        name: "Administrator",
        email: adminEmail,
        password: encode("admin123"),
        role: "admin",
        phone: "+95 9 123456789",
      }).save();
      console.log(`✓ Default Admin created (${adminEmail} / admin123)`);
    } else {
      adminUser.role = "admin";
      adminUser.password = encode("admin123");
      await adminUser.save();
    }

    const tutoreemAdmin = await User.findOne({ email: "admin@tutoreem.edu" });
    if (!tutoreemAdmin) {
      await new User({
        name: "Platform Administrator",
        email: "admin@tutoreem.edu",
        password: encode("admin123"),
        role: "admin",
        phone: "+95 9 123456789",
      }).save();
    }

    const defaultStaff = [
      {
        name: "Sofia Diaz",
        email: "coordinator@funandlearn.com",
        role: "coordinator" as const,
        phone: "+95 9 220011001",
      },
      {
        name: "Morgan Reed",
        email: "finance@funandlearn.com",
        role: "finance_manager" as const,
        phone: "+95 9 220011002",
      },
      {
        name: "Avery Stone",
        email: "content@funandlearn.com",
        role: "content_manager" as const,
        phone: "+95 9 220011003",
      },
    ];

    for (const staffItem of defaultStaff) {
      const exists = await User.findOne({ email: staffItem.email });
      if (!exists) {
        await new User({
          ...staffItem,
          password: encode("staff123"),
          status: "active",
        }).save();
      }
    }

    const studentExists = await User.findOne({ email: "emma.thant@student.edu" });
    if (!studentExists) {
      await new User({
        name: "Emma Thant",
        email: "emma.thant@student.edu",
        password: encode("student123"),
        role: "student",
        studentId: "STU-2026-0001",
        grade: "Grade 8",
        phone: "+95 9 987654321",
      }).save();
      console.log("✓ Default Student created (emma.thant@student.edu / student123)");
    }
  } catch (err) {
    console.error("Error seeding database:", err);
  }
};

if (require.main === module) {
  seedDatabase().then(() => process.exit(0));
}
