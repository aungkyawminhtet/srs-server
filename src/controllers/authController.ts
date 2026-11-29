import { Request, Response, NextFunction } from "express";
const {
  fMs,
  encode,
  decode,
  generateTokens,
  verifyRefreshToken,
  setCache,
  deleteCache,
} = require("../utils/helper");
import User, { generateNextStudentId } from "../models/user";

const ADMIN_WORKSPACE_ROLES = [
  "admin",
  "coordinator",
  "finance_manager",
  "content_manager",
];

function resolveRedirectUrl(role?: string): string {
  if (role && ADMIN_WORKSPACE_ROLES.includes(role)) return "/admin";
  if (role === "instructor" || role === "tutor") return "/instructor";
  return "/dashboard";
}

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const normalizedEmail = String(req.body.email || "").toLowerCase().trim();
    if (!normalizedEmail || !req.body.name || !req.body.password) {
      return next(new Error("Name, email, and password are required"));
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return next(new Error("User with this email already exists"));
    }

    const encodedPassword = encode(req.body.password);
    const role = req.body.role || "student";

    const newUser = await new User({
      name: String(req.body.name).trim(),
      email: normalizedEmail,
      phone: req.body.phone ? String(req.body.phone).trim() : "",
      grade: req.body.grade || "Grade 9 - 10 (High School)",
      avatar: req.body.avatar || "",
      role,
      password: encodedPassword,
    }).save();

    const userObj = newUser.toObject();
    delete (userObj as any).password;

    const tokens = generateTokens(userObj);

    await setCache(newUser._id.toString(), {
      ...userObj,
      token: tokens.accessToken,
    });
    await setCache(`refreshToken:${newUser._id.toString()}`, tokens.refreshToken);

    res.cookie("refreshToken", tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: "strict",
    });

    const redirectUrl = resolveRedirectUrl(userObj.role);

    const result = {
      ...userObj,
      token: tokens.accessToken,
      redirectUrl,
    };

    return fMs(res, "Registration successful", result, 201);
  } catch (err) {
    next(err);
  }
};

export const oauthLogin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const normalizedEmail = String(req.body.email || "").toLowerCase().trim();
    if (!normalizedEmail) {
      return next(new Error("Email is required for OAuth sign-in"));
    }

    let user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      const fallbackRole =
        req.body.role ||
        (normalizedEmail.includes("admin") || normalizedEmail.endsWith("@srs-admin.com")
          ? "admin"
          : normalizedEmail.includes("instructor") || normalizedEmail.includes("teacher")
          ? "instructor"
          : "student");

      user = await new User({
        name: String(req.body.name || normalizedEmail.split("@")[0]).trim(),
        email: normalizedEmail,
        avatar: req.body.avatar || req.body.image || "",
        role: fallbackRole,
        grade: "Grade 9 - 10 (High School)",
        password: encode(`oauth_${Date.now()}_${Math.random().toString(36).slice(2)}`),
      }).save();
    } else {
      let needsSave = false;
      if ((req.body.avatar || req.body.image) && !user.avatar) {
        user.avatar = req.body.avatar || req.body.image;
        needsSave = true;
      }
      if (user.role === "student" && !user.studentId) {
        user.studentId = await generateNextStudentId();
        needsSave = true;
      }
      if (needsSave) {
        await user.save();
      }
    }

    const userObj = user.toObject();
    delete (userObj as any).password;

    const tokens = generateTokens(userObj);

    const redirectUrl = resolveRedirectUrl(userObj.role);

    const result = {
      ...userObj,
      token: tokens.accessToken,
      redirectUrl,
    };

    await setCache(user._id.toString(), result);
    await setCache(`refreshToken:${user._id.toString()}`, tokens.refreshToken);

    return fMs(res, "OAuth user synced", result);
  } catch (err) {
    next(err);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const normalizedEmail = String(req.body.email || "").toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select("-__v");

    if (!user) {
      return next(new Error("Invalid email or password"));
    }

    if (user.status === "suspended") {
      return next(
        new Error("Your account is suspended. Please contact an Administrator.")
      );
    }

    const isPasswordValid = decode(req.body.password, user.password);
    if (!isPasswordValid) {
      return next(new Error("Invalid email or password"));
    }

    if (user.role === "student" && !user.studentId) {
      user.studentId = await generateNextStudentId();
      await user.save();
    }

    const userObj = user.toObject();
    delete (userObj as any).password;

    const tokens = generateTokens(userObj);

    const redirectUrl = resolveRedirectUrl(userObj.role);

    const result = {
      ...userObj,
      token: tokens.accessToken,
      redirectUrl,
    };

    await setCache(user._id.toString(), result);
    await setCache(`refreshToken:${user._id.toString()}`, tokens.refreshToken);

    res.cookie("refreshToken", tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: "strict",
    });

    return fMs(res, "Login successful", result);
  } catch (err) {
    next(err);
  }
};

export const logout = async (req: any, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?._id;
    if (userId) {
      await deleteCache(userId.toString());
      await deleteCache(`refreshToken:${userId.toString()}`);
    }
    res.clearCookie("refreshToken");
    return fMs(res, "Logged out successfully", null);
  } catch (err) {
    next(err);
  }
};

export const getProfile = async (req: any, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?._id;
    const user = await User.findById(userId).select("-password -__v");
    if (!user) {
      return next(new Error("User not found"));
    }

    if (user.role === "student" && !user.studentId) {
      user.studentId = await generateNextStudentId();
      await user.save();
    }

    return fMs(res, "User profile retrieved", user);
  } catch (err) {
    next(err);
  }
};

export const updateProfile = async (req: any, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?._id;
    const user = await User.findById(userId);
    if (!user) {
      return next(new Error("User not found"));
    }

    const { name, email, phone, grade, avatar, password } = req.body;

    if (email && String(email).toLowerCase().trim() !== user.email) {
      const normalizedEmail = String(email).toLowerCase().trim();
      const duplicate = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (duplicate) {
        return next(new Error("Another account already uses this email address"));
      }
      user.email = normalizedEmail;
    }

    if (name !== undefined && String(name).trim()) {
      user.name = String(name).trim();
    }
    if (phone !== undefined) {
      user.phone = String(phone).trim();
    }
    if (grade !== undefined && String(grade).trim()) {
      user.grade = String(grade).trim();
    }
    if (avatar !== undefined) {
      user.avatar = String(avatar);
    }
    if (password && String(password).length >= 6) {
      user.password = encode(String(password));
    }

    if (user.role === "student" && !user.studentId) {
      user.studentId = await generateNextStudentId();
    }

    await user.save();

    const userObj = user.toObject();
    delete (userObj as any).password;

    await setCache(user._id.toString(), userObj);

    return fMs(res, "Profile updated successfully", userObj);
  } catch (err) {
    next(err);
  }
};

export const refreshToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rToken = (req as any).cookies?.refreshToken || req.body?.refreshToken;
    if (!rToken) {
      return next(new Error("Refresh token missing"));
    }
    const decoded = verifyRefreshToken(rToken);
    if (!decoded || !decoded._id) {
      return next(new Error("Invalid or expired refresh token"));
    }
    const user = await User.findById(decoded._id).select("-password -__v");
    if (!user) {
      return next(new Error("User not found"));
    }
    const userObj = user.toObject();
    delete (userObj as any).password;
    const tokens = generateTokens(userObj);

    await setCache(user._id.toString(), {
      ...userObj,
      token: tokens.accessToken,
    });
    await setCache(`refreshToken:${user._id.toString()}`, tokens.refreshToken);

    res.cookie("refreshToken", tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: "strict",
    });

    return fMs(res, "Token refreshed", { token: tokens.accessToken, user: userObj });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  oauthLogin,
  login,
  logout,
  getProfile,
  updateProfile,
  refreshToken,
};
