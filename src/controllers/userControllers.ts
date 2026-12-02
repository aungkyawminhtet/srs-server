import { Request, Response, NextFunction } from "express";
const { fMs, encode, deleteCache } = require("../utils/helper");
import User from "../models/user";
import { logActivity } from "../utils/activityLogger";
const RoleDB = require("../models/role");
const PermitDB = require("../models/permit");
const { register, login } = require("./authController");

const UserDB = User;
const STAFF_ROLES = ["admin", "coordinator", "finance_manager", "content_manager"];

// CRUD: Get all users
const getAllUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { role } = req.query;
    const filter: any = {};
    if (role) filter.role = role;

    const users = await UserDB.find(filter)
      .populate("roles permits enrolledCourses assignedCourses", "-__v")
      .select("-password -__v")
      .sort({ createdAt: -1 });

    return fMs(res, "All users retrieved successfully", users);
  } catch (err) {
    next(err);
  }
};

// CRUD: Get single user by ID
const getUserById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await UserDB.findById(req.params.id)
      .populate("roles permits enrolledCourses assignedCourses", "-__v")
      .select("-password -__v");

    if (!user) {
      return next(new Error("User not found"));
    }

    return fMs(res, "User details retrieved successfully", user);
  } catch (err) {
    next(err);
  }
};

// CRUD: Update user
const updateUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updateData = { ...req.body };

    if (updateData.password) {
      updateData.password = encode(updateData.password);
    }

    const updatedUser = await UserDB.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    })
      .populate("roles permits enrolledCourses assignedCourses", "-__v")
      .select("-password -__v");

    if (!updatedUser) {
      return next(new Error("User not found"));
    }

    return fMs(res, "User updated successfully", updatedUser);
  } catch (err) {
    next(err);
  }
};

// CRUD: Delete user
const deleteUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await UserDB.findById(req.params.id);
    if (!user) {
      return next(new Error("User not found"));
    }

    await UserDB.findByIdAndDelete(req.params.id);
    return fMs(res, "User deleted successfully", null);
  } catch (err) {
    next(err);
  }
};

// --- INSTRUCTOR SPECIFIC CRUD ---
const getInstructors = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const instructors = await UserDB.find({ role: { $in: ["instructor", "tutor"] } })
      .populate("assignedCourses", "title subject category price")
      .select("-password -__v")
      .sort({ createdAt: -1 });

    return fMs(res, "Instructors retrieved successfully", instructors);
  } catch (err) {
    next(err);
  }
};

const createInstructor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password, phone, avatar, assignedCourses, grade } = req.body;

    if (!name || !email) {
      return next(new Error("Name and Email are required"));
    }

    const existing = await UserDB.findOne({ email });
    if (existing) {
      return next(new Error("A user with this email already exists"));
    }

    const hashedPassword = encode(password || "teach2026!");

    const newInstructor = await new UserDB({
      name,
      email,
      phone: phone || "",
      password: hashedPassword,
      role: "instructor",
      avatar: avatar || "",
      assignedCourses: assignedCourses || [],
      grade: grade || "High School / College Prep",
    }).save();

    const result = newInstructor.toObject();
    delete result.password;

    return fMs(res, `Instructor account created for ${name}`, result, 201);
  } catch (err) {
    next(err);
  }
};

const updateInstructor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, phone, avatar, assignedCourses, password } = req.body;
    const updateData: any = {};

    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (avatar !== undefined) updateData.avatar = avatar;
    if (assignedCourses) updateData.assignedCourses = assignedCourses;
    if (password) updateData.password = encode(password);

    const updated = await UserDB.findOneAndUpdate(
      { _id: req.params.id, role: { $in: ["instructor", "tutor"] } },
      updateData,
      { new: true }
    )
      .populate("assignedCourses", "title subject category")
      .select("-password -__v");

    if (!updated) {
      return next(new Error("Instructor not found"));
    }

    return fMs(res, "Instructor account updated successfully", updated);
  } catch (err) {
    next(err);
  }
};

const deleteInstructor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const deleted = await UserDB.findOneAndDelete({
      _id: req.params.id,
      role: { $in: ["instructor", "tutor"] },
    });

    if (!deleted) {
      return next(new Error("Instructor not found"));
    }

    return fMs(res, `Instructor ${deleted.name} deleted successfully`, { _id: deleted._id });
  } catch (err) {
    next(err);
  }
};

// Role management
const addRole = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, roleId } = req.body;
    const user = await UserDB.findById(userId);
    const role = await RoleDB.findById(roleId);

    if (!user) return next(new Error("User not found"));
    if (!role) return next(new Error("Role not found"));

    const hasRole = user.roles?.some((r: any) => r.toString() === role._id.toString());
    if (hasRole) {
      return next(new Error("User already has this role"));
    }

    await UserDB.findByIdAndUpdate(user._id, { $push: { roles: role._id } });
    const result = await UserDB.findById(user._id)
      .populate("roles permits", "-__v")
      .select("-__v -password");

    return fMs(res, "Role added to user successfully", result);
  } catch (err) {
    next(err);
  }
};

const removeRole = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, roleId } = req.body;
    const user = await UserDB.findById(userId);
    const role = await RoleDB.findById(roleId);

    if (!user) return next(new Error("User not found"));
    if (!role) return next(new Error("Role not found"));

    const hasRole = user.roles?.some((r: any) => r.toString() === role._id.toString());
    if (!hasRole) {
      return next(new Error("User does not have this role"));
    }

    await UserDB.findByIdAndUpdate(user._id, { $pull: { roles: role._id } });
    const result = await UserDB.findById(user._id)
      .populate("roles permits", "-__v")
      .select("-__v -password");

    return fMs(res, "Role removed from user successfully", result);
  } catch (err) {
    next(err);
  }
};

const addPermit = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, permitId } = req.body;
    const user = await UserDB.findById(userId);
    const permit = await PermitDB.findById(permitId);

    if (!user) return next(new Error("User not found"));
    if (!permit) return next(new Error("Permit not found"));

    const hasPermit = user.permits?.some((p: any) => p.toString() === permit._id.toString());
    if (hasPermit) {
      return next(new Error("User already has this permit"));
    }

    await UserDB.findByIdAndUpdate(user._id, { $push: { permits: permit._id } });
    const result = await UserDB.findById(user._id)
      .populate("roles permits", "-__v")
      .select("-__v -password");

    return fMs(res, "Permit added to user successfully", result);
  } catch (err) {
    next(err);
  }
};

const removePermit = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, permitId } = req.body;
    const user = await UserDB.findById(userId);
    const permit = await PermitDB.findById(permitId);

    if (!user) return next(new Error("User not found"));
    if (!permit) return next(new Error("Permit not found"));

    const hasPermit = user.permits?.some((p: any) => p.toString() === permit._id.toString());
    if (!hasPermit) {
      return next(new Error("User does not have this permit"));
    }

    await UserDB.findByIdAndUpdate(user._id, { $pull: { permits: permit._id } });
    const result = await UserDB.findById(user._id)
      .populate("roles permits", "-__v")
      .select("-__v -password");

    return fMs(res, "Permit removed from user successfully", result);
  } catch (err) {
    next(err);
  }
};

// --- STAFF & ACCOUNT ROLE MANAGEMENT (ADMIN ONLY) ---
const getStaffAccounts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const staff = await UserDB.find({ role: { $in: STAFF_ROLES } })
      .select("-password -__v")
      .sort({ createdAt: -1 });

    return fMs(res, "Staff accounts retrieved successfully", staff);
  } catch (err) {
    next(err);
  }
};

const createStaffAccount = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password, phone, role, status, avatar } = req.body;
    const normalizedEmail = String(email || "").toLowerCase().trim();

    if (!name || !normalizedEmail) {
      return next(new Error("Name and email address are required"));
    }

    const assignedRole = STAFF_ROLES.includes(role) ? role : "coordinator";

    const existing = await UserDB.findOne({ email: normalizedEmail });
    if (existing) {
      return next(new Error("An account with this email address already exists"));
    }

    const hashedPassword = encode(password && String(password).length >= 6 ? password : "staff2026!");

    const created = await new UserDB({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: phone ? String(phone).trim() : "",
      password: hashedPassword,
      role: assignedRole,
      status: status === "suspended" ? "suspended" : "active",
      avatar: avatar || "",
    }).save();

    const result = created.toObject();
    delete (result as any).password;

    await logActivity({
      req,
      event: "Staff account created",
      record: `${created.name} · ${assignedRole}`,
      category: "Role",
      result: "Created",
      details: `Created ${assignedRole} account for ${created.email}.`,
    });

    return fMs(res, `Staff account created for ${created.name}`, result, 201);
  } catch (err) {
    next(err);
  }
};

const updateStaffAccount = async (req: any, res: Response, next: NextFunction) => {
  try {
    const target = await UserDB.findById(req.params.id);
    if (!target || !STAFF_ROLES.includes(target.role)) {
      return next(new Error("Staff account not found"));
    }

    const { name, email, phone, role, status, password, avatar } = req.body;

    const nextRole = role && STAFF_ROLES.includes(role) ? role : target.role;
    const nextStatus = status === "suspended" ? "suspended" : status === "active" ? "active" : target.status || "active";

    // Safeguard: never demote or suspend the final active Administrator
    if (target.role === "admin" && (nextRole !== "admin" || nextStatus === "suspended")) {
      const otherAdmins = await UserDB.countDocuments({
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
      const duplicate = await UserDB.findOne({
        email: normalizedEmail,
        _id: { $ne: target._id },
      });
      if (duplicate) {
        return next(new Error("Another account already uses this email address"));
      }
      target.email = normalizedEmail;
    }

    if (name !== undefined && String(name).trim()) {
      target.name = String(name).trim();
    }
    if (phone !== undefined) {
      target.phone = String(phone).trim();
    }
    if (avatar !== undefined) {
      target.avatar = String(avatar);
    }
    const previousRole = target.role;
    target.role = nextRole as any;
    target.status = nextStatus as any;

    if (password && String(password).length >= 6) {
      target.password = encode(String(password));
    }

    await target.save();
    await deleteCache(target._id.toString());

    await logActivity({
      req,
      event: previousRole !== nextRole ? "Staff role changed" : "Staff account updated",
      record: `${target.name} · ${nextRole}`,
      category: "Role",
      result: "Updated",
      details:
        previousRole !== nextRole
          ? `Role changed from ${previousRole} to ${nextRole} (status: ${nextStatus}).`
          : `Updated staff account settings (status: ${nextStatus}).`,
    });

    const updated = target.toObject();
    delete (updated as any).password;

    return fMs(res, `Updated role & details for ${target.name}`, updated);
  } catch (err) {
    next(err);
  }
};

const deleteStaffAccount = async (req: any, res: Response, next: NextFunction) => {
  try {
    const target = await UserDB.findById(req.params.id);
    if (!target || !STAFF_ROLES.includes(target.role)) {
      return next(new Error("Staff account not found"));
    }

    if (req.user?._id && String(req.user._id) === String(target._id)) {
      return next(new Error("You cannot delete your own active Administrator account."));
    }

    if (target.role === "admin") {
      const otherAdmins = await UserDB.countDocuments({
        role: "admin",
        status: { $ne: "suspended" },
        _id: { $ne: target._id },
      });
      if (otherAdmins === 0) {
        return next(new Error("Cannot delete the last active Administrator account."));
      }
    }

    await UserDB.findByIdAndDelete(target._id);
    await deleteCache(target._id.toString());

    await logActivity({
      req,
      event: "Staff account deleted",
      record: `${target.name} · ${target.role}`,
      category: "Role",
      result: "Deleted",
      details: `Removed staff account ${target.email}.`,
    });

    return fMs(res, `Staff account ${target.name} removed`, { _id: target._id });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  getAllUsers,
  allUser: getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  getInstructors,
  createInstructor,
  updateInstructor,
  deleteInstructor,
  getStaffAccounts,
  createStaffAccount,
  updateStaffAccount,
  deleteStaffAccount,
  addRole,
  removeRole,
  addPermit,
  removePermit,
};

export {
  register,
  login,
  getAllUsers,
  getAllUsers as allUser,
  getUserById,
  updateUser,
  deleteUser,
  getInstructors,
  createInstructor,
  updateInstructor,
  deleteInstructor,
  getStaffAccounts,
  createStaffAccount,
  updateStaffAccount,
  deleteStaffAccount,
  addRole,
  removeRole,
  addPermit,
  removePermit,
};
