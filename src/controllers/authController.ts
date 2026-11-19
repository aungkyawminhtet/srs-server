import { Request, Response, NextFunction } from "express";
const {
  fMs,
  encode,
  decode,
  generateTokens,
  verifyRefreshToken,
  setCache,
  deleteCache,
  getCache,
} = require("../utils/helper");
import User from "../models/user";

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existingUser = await User.findOne({ email: req.body.email });
    if (existingUser) {
      return next(new Error("User with this email already exists"));
    }

    const encodedPassword = encode(req.body.password);
    const role = req.body.role || "student";

    const userData = {
      ...req.body,
      role,
      password: encodedPassword,
    };

    const newUser = await new User(userData).save();

    const userObj = newUser.toObject();
    delete userObj.password;

    const tokens = generateTokens(userObj);

    // Save session in cache if enabled
    await setCache(newUser._id.toString(), {
      ...userObj,
      token: tokens.accessToken,
    });
    await setCache(`refreshToken:${newUser._id.toString()}`, tokens.refreshToken);

    // Set HTTP-Only Cookie for Refresh Token
    res.cookie("refreshToken", tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      sameSite: "strict",
    });

    const redirectUrl =
      userObj.role === "admin"
        ? "/admin"
        : userObj.role === "instructor" || userObj.role === "tutor"
        ? "/instructor"
        : "/dashboard";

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

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await User.findOne({ email: req.body.email }).select("-__v");

    if (!user) {
      return next(new Error("Invalid email or password"));
    }

    const isPasswordValid = decode(req.body.password, user.password);
    if (!isPasswordValid) {
      return next(new Error("Invalid email or password"));
    }

    const userObj = user.toObject();
    delete userObj.password;

    const tokens = generateTokens(userObj);

    // Auto-direct URL according to user role
    const redirectUrl =
      userObj.role === "admin"
        ? "/admin"
        : userObj.role === "instructor" || userObj.role === "tutor"
        ? "/instructor"
        : "/dashboard";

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
    return fMs(res, "User profile retrieved", user);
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
    delete userObj.password;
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
  login,
  logout,
  getProfile,
  refreshToken,
};
