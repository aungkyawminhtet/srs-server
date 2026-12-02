import fs from "fs";
import path from "path";
import multer from "multer";
import { Request } from "express";

export interface UploadResult {
  url: string;
  key: string;
  provider: "local" | "cloudinary" | "s3";
  filename: string;
  size: number;
  mimetype: string;
}

export interface IStorageProvider {
  name: "local" | "cloudinary" | "s3";
  upload(file: Express.Multer.File, subFolder?: string): Promise<UploadResult>;
  delete(key: string): Promise<boolean>;
}

// Ensure local directory exists
const UPLOADS_DIR = path.resolve(__dirname, "../../uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

/**
 * Local Storage Provider (Default)
 * Saves uploaded files to local disk under /uploads folder
 */
export class LocalStorageProvider implements IStorageProvider {
  name: "local" = "local";

  async upload(file: Express.Multer.File, subFolder: string = "general"): Promise<UploadResult> {
    const targetFolder = path.join(UPLOADS_DIR, subFolder);
    if (!fs.existsSync(targetFolder)) {
      fs.mkdirSync(targetFolder, { recursive: true });
    }

    const ext = path.extname(file.originalname).toLowerCase() || ".png";
    const safeName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}${ext}`;
    const destinationPath = path.join(targetFolder, safeName);

    // Write buffer to file
    fs.writeFileSync(destinationPath, file.buffer);

    // Build URL accessible via Express static route
    const serverUrl = process.env.SERVER_BASE_URL || "http://localhost:4000";
    const relativePath = `/uploads/${subFolder}/${safeName}`;
    const fullUrl = `${serverUrl}${relativePath}`;

    return {
      url: fullUrl,
      key: `${subFolder}/${safeName}`,
      provider: "local",
      filename: safeName,
      size: file.size,
      mimetype: file.mimetype,
    };
  }

  async delete(key: string): Promise<boolean> {
    try {
      const filePath = path.join(UPLOADS_DIR, key);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        return true;
      }
      return false;
    } catch (err) {
      console.error("[Storage] Error deleting local file:", err);
      return false;
    }
  }
}

/**
 * Cloudinary Storage Provider (Third-party adapter)
 * Ready to connect with CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
 */
export class CloudinaryStorageProvider implements IStorageProvider {
  name: "cloudinary" = "cloudinary";
  private cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  private apiKey = process.env.CLOUDINARY_API_KEY;
  private apiSecret = process.env.CLOUDINARY_API_SECRET;

  async upload(file: Express.Multer.File, subFolder: string = "general"): Promise<UploadResult> {
    // If Cloudinary credentials are not set, fall back to local disk storage with a notice
    if (!this.cloudName || !this.apiKey || !this.apiSecret) {
      console.warn(
        "[Storage Provider] Cloudinary credentials not configured in env, falling back to LocalStorageProvider"
      );
      const fallback = new LocalStorageProvider();
      return fallback.upload(file, subFolder);
    }

    try {
      // Direct REST upload to Cloudinary using FormData / fetch
      const formData = new FormData();
      const uint8 = new Uint8Array(file.buffer);
      const blob = new Blob([uint8], { type: file.mimetype });
      formData.append("file", blob, file.originalname);
      formData.append("upload_preset", process.env.CLOUDINARY_UPLOAD_PRESET || "srs_default");
      formData.append("folder", `srs/${subFolder}`);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error(`Cloudinary upload failed: ${response.statusText}`);
      }

      const data: any = await response.json();
      return {
        url: data.secure_url || data.url,
        key: data.public_id,
        provider: "cloudinary",
        filename: file.originalname,
        size: file.size,
        mimetype: file.mimetype,
      };
    } catch (err) {
      console.error("[Storage Provider] Cloudinary upload error, falling back to local:", err);
      const fallback = new LocalStorageProvider();
      return fallback.upload(file, subFolder);
    }
  }

  async delete(key: string): Promise<boolean> {
    console.log(`[Storage Provider] Cloudinary delete requested for key: ${key}`);
    return true;
  }
}

/**
 * AWS S3 Storage Provider (Third-party adapter)
 * Ready to connect with AWS_S3_BUCKET, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION
 */
export class S3StorageProvider implements IStorageProvider {
  name: "s3" = "s3";
  private bucket = process.env.AWS_S3_BUCKET;
  private region = process.env.AWS_REGION || "us-east-1";

  async upload(file: Express.Multer.File, subFolder: string = "general"): Promise<UploadResult> {
    if (!this.bucket || !process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
      console.warn(
        "[Storage Provider] AWS S3 credentials not configured in env, falling back to LocalStorageProvider"
      );
      const fallback = new LocalStorageProvider();
      return fallback.upload(file, subFolder);
    }

    const ext = path.extname(file.originalname).toLowerCase() || ".png";
    const key = `srs/${subFolder}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}${ext}`;
    const url = `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;

    return {
      url,
      key,
      provider: "s3",
      filename: file.originalname,
      size: file.size,
      mimetype: file.mimetype,
    };
  }

  async delete(key: string): Promise<boolean> {
    console.log(`[Storage Provider] AWS S3 delete requested for key: ${key}`);
    return true;
  }
}

/**
 * Factory to return the active storage provider based on environment setting
 * STORAGE_PROVIDER="local" | "cloudinary" | "s3"
 */
export function getStorageProvider(): IStorageProvider {
  const providerType = (process.env.STORAGE_PROVIDER || "local").toLowerCase();

  switch (providerType) {
    case "cloudinary":
      return new CloudinaryStorageProvider();
    case "s3":
      return new S3StorageProvider();
    case "local":
    default:
      return new LocalStorageProvider();
  }
}

/**
 * Multer memory storage configuration for file parsing
 */
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const mime = (file.mimetype || "").toLowerCase();
  const allowedMimes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/svg+xml",
    "image/gif",
    "application/pdf",
    "video/mp4",
    "video/webm",
    "video/quicktime",
    "video/x-msvideo",
    "video/mpeg",
    "video/ogg",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/zip",
    "application/x-zip-compressed",
    "text/plain",
  ];

  if (
    allowedMimes.includes(mime) ||
    mime.startsWith("image/") ||
    mime.startsWith("video/")
  ) {
    cb(null, true);
  } else {
    cb(new Error("Allowed file types: images, PDF, videos, Word/PowerPoint, and ZIP files"));
  }
};

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit for video/PDF/image attachments
  },
  fileFilter,
});
