import express from "express";
const router = express.Router();
const {
  register,
  login,
  logout,
  refreshToken,
} = require("../controllers/authController");
const { validateBody } = require("../utils/validator");
const { userSchema, loginSchema } = require("../utils/schema");

router.post("/register", validateBody(userSchema.bodySchema), register);
router.post("/login", validateBody(loginSchema.bodySchema), login);
router.post("/logout", logout);
router.post("/refresh-token", refreshToken);

module.exports = router;
export default router;

