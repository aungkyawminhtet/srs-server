import { Request, Response, NextFunction } from "express";
const { fMs, encode } = require("../utils/helper");
import User from "../models/user";

export const getStudents = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { search, grade } = req.query;
    const query: any = { role: "student" };

    if (grade && grade !== "all") {
      query.grade = grade;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { studentId: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ];
    }

    const students = await User.find(query)
      .select("-password -__v")
      .populate("enrolledCourses", "title subject category price")
      .sort({ createdAt: -1 });

    return fMs(res, "Students list retrieved", students);
  } catch (err) {
    next(err);
  }
};

export const getStudentById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: "student" })
      .select("-password -__v")
      .populate("enrolledCourses", "title subject category price lessonsCount");

    if (!student) {
      return next(new Error("Student not found"));
    }

    return fMs(res, "Student profile retrieved", student);
  } catch (err) {
    next(err);
  }
};

export const createStudent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, phone, grade, password, avatar, enrolledCourses } = req.body;

    if (!name || !email) {
      return next(new Error("Name and Email are required"));
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new Error("A user with this email already exists"));
    }

    // Auto-generate student ID
    const count = await User.countDocuments({ role: "student" });
    const year = new Date().getFullYear();
    const studentId = `STU-${year}-${String(count + 1).padStart(4, "0")}`;

    const defaultPassword = password || "student2026!";
    const hashedPassword = encode(defaultPassword);

    const newStudent = await new User({
      name,
      email,
      phone: phone || "",
      grade: grade || "Grade 8",
      studentId,
      password: hashedPassword,
      role: "student",
      avatar: avatar || "",
      enrolledCourses: enrolledCourses || [],
    }).save();

    const result = newStudent.toObject();
    delete result.password;

    return fMs(res, `Student account created for ${name} with ID: ${studentId}`, result, 201);
  } catch (err) {
    next(err);
  }
};

export const updateStudent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, phone, grade, avatar, enrolledCourses, password } = req.body;
    const updateData: any = {};

    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (grade) updateData.grade = grade;
    if (avatar !== undefined) updateData.avatar = avatar;
    if (enrolledCourses) updateData.enrolledCourses = enrolledCourses;
    if (password) updateData.password = encode(password);

    const updated = await User.findOneAndUpdate(
      { _id: req.params.id, role: "student" },
      updateData,
      { new: true }
    )
      .select("-password -__v")
      .populate("enrolledCourses", "title subject category");

    if (!updated) {
      return next(new Error("Student not found"));
    }

    return fMs(res, "Student profile updated successfully", updated);
  } catch (err) {
    next(err);
  }
};

export const deleteStudent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await User.findOneAndDelete({ _id: req.params.id, role: "student" });
    if (!deleted) {
      return next(new Error("Student not found"));
    }

    return fMs(res, `Student ${deleted.name} (${deleted.studentId}) deleted successfully`, {
      _id: deleted._id,
      studentId: deleted.studentId,
    });
  } catch (err) {
    next(err);
  }
};

export const exportStudents = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const students = await User.find({ role: "student" })
      .select("studentId name email phone grade avatar enrolledCourses createdAt")
      .populate("enrolledCourses", "title")
      .sort({ createdAt: -1 });

    const exportData = students.map((s, idx) => ({
      index: idx + 1,
      studentId: s.studentId || `STU-2026-${String(idx + 1).padStart(4, "0")}`,
      name: s.name,
      email: s.email,
      phone: s.phone || "-",
      grade: s.grade || "Grade 8",
      avatar: s.avatar || "",
      enrolledCount: s.enrolledCourses?.length || 0,
      registeredDate: new Date(s.createdAt).toLocaleDateString(),
    }));

    return fMs(res, "Student registry export data ready", exportData);
  } catch (err) {
    next(err);
  }
};
