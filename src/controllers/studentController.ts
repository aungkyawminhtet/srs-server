import { Request, Response, NextFunction } from "express";
const { fMs, encode, deleteCache } = require("../utils/helper");
import User, { generateNextStudentId } from "../models/user";
import { logActivity } from "../utils/activityLogger";

const NON_TUTOR_ROLES = [
  "student",
  "admin",
  "coordinator",
  "finance_manager",
  "content_manager",
] as const;

export const getStudents = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { search, grade, role, status, scope } = req.query;
    const query: any = {};

    if (scope === "users") {
      if (role && role !== "all" && NON_TUTOR_ROLES.includes(String(role) as any)) {
        query.role = String(role);
      } else {
        query.role = { $nin: ["tutor", "instructor"] };
      }
    } else {
      query.role = "student";
    }

    if (grade && grade !== "all") {
      query.grade = grade;
    }

    if (status && status !== "all") {
      query.status = status;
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

    return fMs(res, "Accounts list retrieved", students);
  } catch (err) {
    next(err);
  }
};

export const getStudentById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const student = await User.findOne({
      _id: req.params.id,
      role: { $nin: ["tutor", "instructor"] },
    })
      .select("-password -__v")
      .populate("enrolledCourses", "title subject category price lessonsCount");

    if (!student) {
      return next(new Error("Account not found"));
    }

    return fMs(res, "Account profile retrieved", student);
  } catch (err) {
    next(err);
  }
};

export const createStudent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, phone, grade, password, avatar, enrolledCourses } = req.body;
    const normalizedEmail = String(email || "").toLowerCase().trim();

    if (!name || !normalizedEmail) {
      return next(new Error("Name and Email are required"));
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return next(new Error("A user with this email already exists"));
    }

    const defaultPassword = password || "student2026!";
    const hashedPassword = encode(defaultPassword);

    // Default registered account role is always student; Admin manages roles later
    const newStudent = await new User({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: phone ? String(phone).trim() : "",
      grade: grade || "Grade 8",
      password: hashedPassword,
      role: "student",
      status: "active",
      avatar: avatar || "",
      enrolledCourses: enrolledCourses || [],
    }).save();

    const result = newStudent.toObject();
    delete (result as any).password;

    await logActivity({
      req,
      event: "User account created",
      record: `${newStudent.name} (${newStudent.studentId || newStudent.email})`,
      category: "User",
      result: "Created",
      details: `Created student account for ${newStudent.email}.`,
    });

    return fMs(
      res,
      `Account created for ${newStudent.name} (${newStudent.studentId})`,
      result,
      201
    );
  } catch (err) {
    next(err);
  }
};

export const updateStudent = async (req: any, res: Response, next: NextFunction) => {
  try {
    const target = await User.findOne({
      _id: req.params.id,
      role: { $nin: ["tutor", "instructor"] },
    });
    if (!target) {
      return next(new Error("Account not found"));
    }

    const { name, email, phone, grade, avatar, enrolledCourses, password, role, status } =
      req.body;

    const callerRole = String(req.user?.role || "").toLowerCase();
    const callerIsAdmin = callerRole === "admin" || callerRole === "owner";

    if (!callerIsAdmin && target.role !== "student") {
      return next(new Error("Only Administrators can modify staff or admin accounts."));
    }

    let nextRole = target.role;
    if (role !== undefined && role !== target.role) {
      if (!callerIsAdmin) {
        return next(new Error("Only Administrators can change account roles."));
      }
      if (!NON_TUTOR_ROLES.includes(role)) {
        return next(new Error("Invalid account role selected."));
      }
      nextRole = role;
    }

    const nextStatus =
      status === "suspended"
        ? "suspended"
        : status === "active"
        ? "active"
        : target.status || "active";

    // Safeguard: never demote or suspend the last active Administrator
    if (target.role === "admin" && (nextRole !== "admin" || nextStatus === "suspended")) {
      const otherAdmins = await User.countDocuments({
        role: "admin",
        status: { $ne: "suspended" },
        _id: { $ne: target._id },
      });
      if (otherAdmins === 0) {
        return next(
          new Error("Cannot demote or suspend the last active Administrator account.")
        );
      }
    }

    if (email && String(email).toLowerCase().trim() !== target.email) {
      const normalizedEmail = String(email).toLowerCase().trim();
      const duplicate = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: target._id },
      });
      if (duplicate) {
        return next(new Error("Another account already uses this email address"));
      }
      target.email = normalizedEmail;
    }

    if (name !== undefined && String(name).trim()) target.name = String(name).trim();
    if (phone !== undefined) target.phone = String(phone).trim();
    if (grade !== undefined && String(grade).trim()) target.grade = String(grade).trim();
    if (avatar !== undefined) target.avatar = String(avatar);
    if (Array.isArray(enrolledCourses)) target.enrolledCourses = enrolledCourses as any;
    if (password && String(password).length >= 6) target.password = encode(String(password));

    const previousRole = target.role;
    const previousStatus = target.status || "active";
    target.role = nextRole as any;
    target.status = nextStatus as any;

    if (target.role === "student" && !target.studentId) {
      target.studentId = await generateNextStudentId();
    }

    await target.save();
    await deleteCache(target._id.toString());

    const roleChanged = previousRole !== nextRole;
    await logActivity({
      req,
      event: roleChanged ? "Account role changed" : "User account updated",
      record: `${target.name} · ${nextRole}`,
      category: roleChanged ? "Role" : "User",
      result: "Updated",
      details: roleChanged
        ? `Role changed from ${previousRole} to ${nextRole} (status: ${nextStatus}).`
        : `Updated profile/status (${previousStatus} → ${nextStatus}) for ${target.email}.`,
    });

    const updated = await User.findById(target._id)
      .select("-password -__v")
      .populate("enrolledCourses", "title subject category");

    return fMs(res, "Account updated successfully", updated);
  } catch (err) {
    next(err);
  }
};

export const deleteStudent = async (req: any, res: Response, next: NextFunction) => {
  try {
    const target = await User.findOne({
      _id: req.params.id,
      role: { $nin: ["tutor", "instructor"] },
    });
    if (!target) {
      return next(new Error("Account not found"));
    }

    const callerRole = String(req.user?.role || "").toLowerCase();
    const callerIsAdmin = callerRole === "admin" || callerRole === "owner";

    if (!callerIsAdmin && target.role !== "student") {
      return next(new Error("Only Administrators can delete staff or admin accounts."));
    }

    if (req.user?._id && String(req.user._id) === String(target._id)) {
      return next(new Error("You cannot delete your own active account."));
    }

    if (target.role === "admin") {
      const otherAdmins = await User.countDocuments({
        role: "admin",
        status: { $ne: "suspended" },
        _id: { $ne: target._id },
      });
      if (otherAdmins === 0) {
        return next(new Error("Cannot delete the last active Administrator account."));
      }
    }

    await User.findByIdAndDelete(target._id);
    await deleteCache(target._id.toString());

    await logActivity({
      req,
      event: "User account deleted",
      record: `${target.name} · ${target.role}`,
      category: "User",
      result: "Deleted",
      details: `Removed account ${target.email}.`,
    });

    return fMs(res, `Account ${target.name} deleted successfully`, {
      _id: target._id,
      studentId: target.studentId || "",
    });
  } catch (err) {
    next(err);
  }
};

export const exportStudents = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const students = await User.find({ role: { $nin: ["tutor", "instructor"] } })
      .select("studentId name email phone role status grade avatar enrolledCourses createdAt")
      .populate("enrolledCourses", "title")
      .sort({ createdAt: -1 });

    const exportData = students.map((s, idx) => ({
      index: idx + 1,
      studentId: s.studentId || "-",
      name: s.name,
      email: s.email,
      role: s.role,
      status: s.status || "active",
      phone: s.phone || "-",
      grade: s.grade || "-",
      avatar: s.avatar || "",
      enrolledCount: s.enrolledCourses?.length || 0,
      registeredDate: new Date(s.createdAt).toLocaleDateString(),
    }));

    return fMs(res, "User registry export data ready", exportData);
  } catch (err) {
    next(err);
  }
};
