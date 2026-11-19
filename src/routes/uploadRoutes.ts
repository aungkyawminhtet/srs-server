import express, { Request, Response, NextFunction } from "express";
import { uploadMiddleware, getStorageProvider } from "../utils/storage";
const { fMs } = require("../utils/helper");
const { validateToken } = require("../utils/validator");

const router = express.Router();

/**
 * POST /api/v1/upload
 * Upload an image file (multipart/form-data with field 'file' or 'image')
 */
router.post(
  "/",
  uploadMiddleware.single("file"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          con: false,
          msg: "No file was uploaded. Please provide a file under form field 'file'",
        });
      }

      const folder = (req.body.folder || req.query.folder || "general") as string;
      const provider = getStorageProvider();
      const result = await provider.upload(req.file, folder);

      return fMs(res, "Image uploaded successfully", result, 201);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/upload/base64
 * Upload image as Base64 string fallback
 */
router.post("/base64", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { base64Data, filename = "image.png", folder = "general" } = req.body;
    if (!base64Data) {
      return res.status(400).json({
        con: false,
        msg: "Missing 'base64Data' in request body",
      });
    }

    const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    let buffer: Buffer;
    let mimetype = "image/png";

    if (matches && matches.length === 3) {
      mimetype = matches[1];
      buffer = Buffer.from(matches[2], "base64");
    } else {
      buffer = Buffer.from(base64Data, "base64");
    }

    const mockFile: Express.Multer.File = {
      buffer,
      originalname: filename,
      mimetype,
      size: buffer.length,
      fieldname: "file",
      encoding: "7bit",
      destination: "",
      filename,
      path: "",
      stream: null as any,
    };

    const provider = getStorageProvider();
    const result = await provider.upload(mockFile, folder);

    return fMs(res, "Base64 image uploaded successfully", result, 201);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/upload/provider
 * Get currently active storage provider info
 */
router.get("/provider", (req: Request, res: Response) => {
  const provider = getStorageProvider();
  return fMs(res, "Active storage provider details", {
    provider: provider.name,
    isLocal: provider.name === "local",
    thirdPartyReady: {
      cloudinary: !!process.env.CLOUDINARY_CLOUD_NAME,
      s3: !!process.env.AWS_S3_BUCKET,
    },
  });
});

export default router;
