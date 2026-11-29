import express from "express";
const router = express.Router();
const {
  register,
  oauthLogin,
  login,
  logout,
  getProfile,
  updateProfile,
  refreshToken,
} = require("../controllers/authController");
const { validateBody, validateToken } = require("../utils/validator");
const { userSchema, loginSchema } = require("../utils/schema");

router.post("/register", validateBody(userSchema.bodySchema), register);
router.post("/oauth", oauthLogin);
router.post("/login", validateBody(loginSchema.bodySchema), login);
router.get("/profile", validateToken, getProfile);
router.put("/profile", validateToken, validateBody(userSchema.updateSchema), updateProfile);
router.post("/logout", logout);
router.post("/refresh", refreshToken);
router.post("/refresh-token", refreshToken);

module.exports = router;
export default router;
