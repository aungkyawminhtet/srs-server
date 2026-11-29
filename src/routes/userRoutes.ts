import express from "express";
const router = express.Router();
const { userSchema, loginSchema, idSchema } = require("../utils/schema");
const {
  validateBody,
  validateParams,
  validateToken,
  validateRole,
  hasAnyRole,
} = require("../utils/validator");
const {
  register,
  login,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  getInstructors,
  createInstructor,
  updateInstructor,
  deleteInstructor,
  getStaffAccounts,
  createStaffAccount,
  updateStaffAccount,
  deleteStaffAccount,
  addRole,
  removeRole,
  addPermit,
  removePermit,
} = require("../controllers/userControllers");

// Auth convenience routes matching nodejs-adv
router.post("/register", validateBody(userSchema.bodySchema), register);
router.post("/login", validateBody(loginSchema.bodySchema), login);

// Staff & Sub-Admin Account Role Management (Administrator only)
router.get("/staff", [validateToken, hasAnyRole(["admin", "owner"])], getStaffAccounts);
router.post("/staff", [validateToken, hasAnyRole(["admin", "owner"])], createStaffAccount);
router.put("/staff/:id", [validateToken, hasAnyRole(["admin", "owner"])], updateStaffAccount);
router.delete("/staff/:id", [validateToken, hasAnyRole(["admin", "owner"])], deleteStaffAccount);

// Instructor-specific management (Admin & Academic Coordinator)
router.get("/instructors/list", [validateToken, hasAnyRole(["admin", "owner", "coordinator"])], getInstructors);
router.post("/instructors", [validateToken, hasAnyRole(["admin", "owner", "coordinator"])], createInstructor);
router.put("/instructors/:id", [validateToken, hasAnyRole(["admin", "owner", "coordinator"])], updateInstructor);
router.delete("/instructors/:id", [validateToken, hasAnyRole(["admin", "owner", "coordinator"])], deleteInstructor);

// CRUD: User Routes (Admin only for list & delete; authenticated user or admin for detail & update)
router.get("/", [validateToken, hasAnyRole(["admin", "owner"])], getAllUsers);
router.get("/:id", validateParams(idSchema, "id"), validateToken, getUserById);
router.put("/:id", validateParams(idSchema, "id"), validateToken, updateUser);
router.delete("/:id", validateParams(idSchema, "id"), [validateToken, hasAnyRole(["admin", "owner"])], deleteUser);

// Role & Permit Management (Owner only)
router.post("/add/role", [
  validateToken,
  hasAnyRole(["admin", "owner"]),
  validateBody(userSchema.addRoleSchema),
  addRole,
]);

router.post("/remove/role", [
  validateToken,
  hasAnyRole(["admin", "owner"]),
  validateBody(userSchema.addRoleSchema),
  removeRole,
]);

router.post("/add/permit", [
  validateToken,
  hasAnyRole(["admin", "owner"]),
  validateBody(userSchema.addPermitSchema),
  addPermit,
]);

router.post("/remove/permit", [
  validateToken,
  hasAnyRole(["admin", "owner"]),
  validateBody(userSchema.addPermitSchema),
  removePermit,
]);

export default router;
