import { Request, Response, NextFunction } from "express";
import User from "../models/user";
const { verifyToken, getCache } = require("./helper");

function createHttpError(message: string, status: number): Error {
  const err: any = new Error(message);
  err.status = status;
  return err;
}

const validateBody = (schema: any) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.validate(req.body);
    if (result.error) {
      return next(createHttpError(result.error.details[0].message, 400));
    }
    next();
  };
};

const validateParams = (schema: any, name: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const obj = {
      [name]: req.params[name],
    };

    const result = schema.validate(obj);
    if (result.error) {
      return next(createHttpError(result.error.details[0].message, 400));
    }
    next();
  };
};

const validateToken = async (req: any, res: Response, next: NextFunction) => {
  const tokenHeader = req.headers["authorization"];

  if (!tokenHeader) {
    return next(createHttpError("Token not provided", 401));
  }

  const authHeader = tokenHeader.split(" ")[1];
  if (!authHeader) {
    return next(createHttpError("Token not provided", 401));
  }

  // Support local dev session fallback tokens seamlessly
  if (process.env.NODE_ENV !== "production" && authHeader.startsWith("mock-token-")) {
    const roleMap: Record<string, string> = {
      "mock-token-admin": "admin",
      "mock-token-coordinator": "coordinator",
      "mock-token-finance_manager": "finance_manager",
      "mock-token-content_manager": "content_manager",
      "mock-token-instructor": "instructor",
      "mock-token-student": "student",
    };
    const mappedRole = roleMap[authHeader] || "student";
    const dbUser = await User.findOne({ role: mappedRole }).select("-password -__v");
    req.user = dbUser || {
      _id: `USR-${mappedRole.toUpperCase()}`,
      name: mappedRole === "admin" ? "Administrator" : "User",
      role: mappedRole,
    };
    return next();
  }

  const decoded = verifyToken(authHeader);
  if (!decoded) {
    return next(createHttpError("Invalid or expired token", 401));
  }

  let user = await getCache(decoded._id);
  if (!user) {
    user = await User.findById(decoded._id).select("-password -__v");
  }

  if (!user) {
    return next(createHttpError("User not found", 401));
  }

  if (user.status === "suspended") {
    return next(createHttpError("Account is suspended", 403));
  }

  req.user = user;
  next();
};

const attachUserIfPresent = async (req: any, res: Response, next: NextFunction) => {
  try {
    const tokenHeader = req.headers["authorization"];
    if (!tokenHeader) return next();
    const authHeader = tokenHeader.split(" ")[1];
    if (!authHeader) return next();

    const decoded = verifyToken(authHeader);
    if (!decoded || !decoded._id) return next();

    let user = await getCache(decoded._id);
    if (!user) {
      user = await User.findById(decoded._id).select("-password -__v");
    }
    if (user) {
      req.user = user;
    }
  } catch {
    // Ignore invalid/expired optional auth header
  }
  next();
};

const validateRole = (role: string) => {
  return (req: any, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(createHttpError("Unauthorized access: User not authenticated", 401));
    }

    const targetRole = role.toLowerCase();
    const userRole = (req.user.role || "").toLowerCase();
    const userRoleNames = (req.user.roles || []).map((r: any) =>
      (r.name || r).toString().toLowerCase()
    );

    const isAdminOrOwnerMatch =
      (targetRole === "admin" || targetRole === "owner") &&
      (userRole === "admin" || userRole === "owner");

    const hasMatchingRole =
      isAdminOrOwnerMatch ||
      userRole === targetRole ||
      userRoleNames.includes(targetRole);

    if (hasMatchingRole) {
      next();
    } else {
      return next(createHttpError(`Unauthorized access: Requires '${role}' role`, 403));
    }
  };
};

const hasAnyRole = (roles: string[]) => {
  return (req: any, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(createHttpError("Unauthorized access: User not authenticated", 401));
    }

    const lowerRoles = roles.map((r) => r.toLowerCase());
    const userRole = (req.user.role || "").toLowerCase();
    const userRoleNames = (req.user.roles || []).map((r: any) =>
      (r.name || r).toString().toLowerCase()
    );

    const isAdminMatch =
      (lowerRoles.includes("admin") || lowerRoles.includes("owner")) &&
      (userRole === "admin" || userRole === "owner");

    const hasRole =
      isAdminMatch ||
      lowerRoles.includes(userRole) ||
      userRoleNames.some((r: string) => lowerRoles.includes(r));

    if (!hasRole) {
      return next(
        createHttpError(
          `Unauthorized access: Requires one of [${roles.join(", ")}] roles`,
          403
        )
      );
    }
    next();
  };
};

const validatePermit = (permit: string) => {
  return (req: any, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(createHttpError("Unauthorized access: User not authenticated", 401));
    }

    const userPermits = (req.user.permits || []).map((p: any) =>
      (p.name || p).toString().toLowerCase()
    );

    if (userPermits.includes(permit.toLowerCase())) {
      next();
    } else {
      return next(createHttpError("Unauthorized access Permit!", 403));
    }
  };
};

const hasAnyPermit = (permits: string[]) => {
  return (req: any, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(createHttpError("Unauthorized access: User not authenticated", 401));
    }

    const lowerPermits = permits.map((p) => p.toLowerCase());
    const userPermitNames = (req.user.permits || []).map((p: any) =>
      (p.name || p).toString().toLowerCase()
    );

    const hasPermit = userPermitNames.some((p: string) => lowerPermits.includes(p));
    if (!hasPermit) {
      return next(createHttpError("Unauthorized access from any Permit!", 403));
    }
    next();
  };
};

module.exports = {
  validateBody,
  validateParams,
  validateToken,
  attachUserIfPresent,
  validateRole,
  hasAnyRole,
  validatePermit,
  hasAnyPermit,
};

export {
  validateBody,
  validateParams,
  validateToken,
  attachUserIfPresent,
  validateRole,
  hasAnyRole,
  validatePermit,
  hasAnyPermit,
};
