import express from "express";
const router = express.Router();
import {
  getLibraryItems,
  getLibraryItemById,
  createLibraryItem,
  updateLibraryItem,
  deleteLibraryItem,
  toggleSaveLibraryItem,
} from "../controllers/libraryController";
import {
  attachUserIfPresent,
  validateToken,
  hasAnyRole,
} from "../utils/validator";

const LIBRARY_WRITERS = [
  "admin",
  "owner",
  "content_manager",
  "coordinator",
  "instructor",
  "tutor",
];

router.get("/", attachUserIfPresent, getLibraryItems);
router.get("/:id", attachUserIfPresent, getLibraryItemById);
router.post("/", [validateToken, hasAnyRole(LIBRARY_WRITERS)], createLibraryItem);
router.put("/:id", [validateToken, hasAnyRole(LIBRARY_WRITERS)], updateLibraryItem);
router.delete("/:id", [validateToken, hasAnyRole(LIBRARY_WRITERS)], deleteLibraryItem);
router.patch("/:id/save", validateToken, toggleSaveLibraryItem);

export default router;
