import express from "express";
const router = express.Router();
import {
  getLibraryItems,
  createLibraryItem,
  toggleSaveLibraryItem,
} from "../controllers/libraryController";

router.get("/", getLibraryItems);
router.post("/", createLibraryItem);
router.patch("/:id/save", toggleSaveLibraryItem);

export default router;
