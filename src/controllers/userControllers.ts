import { Request, Response, NextFunction } from "express";
const { fMs, encode } = require("../utils/helper");
const UserDB = require("../models/user");
const RoleDB = require("../models/role");
const PermitDB = require("../models/permit");
const { register, login } = require("./authController");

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
  addRole,
  removeRole,
  addPermit,
  removePermit,
};
