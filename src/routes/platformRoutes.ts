import express from "express";
import {
  getPlatformPosts,
  getPlatformPostByIdOrSlug,
  createPlatformPost,
  updatePlatformPost,
  deletePlatformPost,
  getSiteContact,
  updateSiteContact,
} from "../controllers/platformController";
import { validateToken, hasAnyRole } from "../utils/validator";

const router = express.Router();
const CONTENT_EDITORS = ["admin", "owner", "content_manager"];

// Public read endpoints
router.get("/posts", getPlatformPosts);
router.get("/posts/:idOrSlug", getPlatformPostByIdOrSlug);
router.get("/contact", getSiteContact);

// Admin & Content Manager write endpoints
router.post("/posts", [validateToken, hasAnyRole(CONTENT_EDITORS)], createPlatformPost);
router.put("/posts/:id", [validateToken, hasAnyRole(CONTENT_EDITORS)], updatePlatformPost);
router.delete("/posts/:id", [validateToken, hasAnyRole(CONTENT_EDITORS)], deletePlatformPost);
router.put("/contact", [validateToken, hasAnyRole(CONTENT_EDITORS)], updateSiteContact);

export default router;
