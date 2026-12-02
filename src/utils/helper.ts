import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Response } from "express";

// In-memory fallback or Redis integration
const memoryCache = new Map<string, string>();

let Redis: any;

if (process.env.DISABLE_REDIS === "true") {
  Redis = {
    get: async (key: string) => memoryCache.get(key) || null,
    set: async (key: string, val: string) => {
      memoryCache.set(key, val);
      return "OK";
    },
    del: async (key: string) => {
      memoryCache.delete(key);
      return 1;
    },
  };
} else {
  try {
    Redis = require("async-redis").createClient();
  } catch (error) {
    console.warn(
      "Redis client not available, using in-memory cache fallback. Set DISABLE_REDIS=true to suppress this warning."
    );
    Redis = {
      get: async (key: string) => memoryCache.get(key) || null,
      set: async (key: string, val: string) => {
        memoryCache.set(key, val);
        return "OK";
      },
      del: async (key: string) => {
        memoryCache.delete(key);
        return 1;
      },
    };
  }
}

const fMs = (res: Response, msg: string, result: any = null, status: number = 200) => {
  return res.status(status).json({
    con: true,
    msg,
    data: result,
  });
};

const getCache = async (id: any) => {
  try {
    const cached = await Redis.get(id.toString());
    return cached ? JSON.parse(cached) : null;
  } catch (err) {
    console.error("Cache parse error:", err);
    return null;
  }
};

const setCache = async (id: any, data: any) => {
  return await Redis.set(id.toString(), JSON.stringify(data));
};

const deleteCache = async (id: any) => {
  return await Redis.del(id.toString());
};

const encode = (data: string): string => {
  return bcrypt.hashSync(data, 10);
};

const decode = (data: string, hash: string): boolean => {
  return bcrypt.compareSync(data, hash);
};

const token = (payload: any): string => {
  const secretKey = process.env.SECRET_KEY || "default_secret_key";
  return jwt.sign(payload, secretKey, { expiresIn: "24h" });
};

const verifyToken = (tokenStr: string): any => {
  const secretKey = process.env.SECRET_KEY || "default_secret_key";
  try {
    return jwt.verify(tokenStr, secretKey);
  } catch (err) {
    return null;
  }
};

const generateTokens = (payload: any) => {
  const secretKey = process.env.SECRET_KEY || "default_secret_key";
  const refreshKey = process.env.REFRESH_SECRET_KEY || "default_refresh_secret_key";
  const accessToken = jwt.sign(payload, secretKey, { expiresIn: "24h" });
  const refreshToken = jwt.sign({ _id: payload._id }, refreshKey, { expiresIn: "7d" });
  return { accessToken, refreshToken };
};

const verifyRefreshToken = (tokenStr: string): any => {
  const refreshKey = process.env.REFRESH_SECRET_KEY || "default_refresh_secret_key";
  try {
    return jwt.verify(tokenStr, refreshKey);
  } catch (err) {
    return null;
  }
};

module.exports = {
  fMs,
  encode,
  decode,
  token,
  verifyToken,
  generateTokens,
  verifyRefreshToken,
  getCache,
  setCache,
  deleteCache,
};

export {
  fMs,
  encode,
  decode,
  token,
  verifyToken,
  generateTokens,
  verifyRefreshToken,
  getCache,
  setCache,
  deleteCache,
};

