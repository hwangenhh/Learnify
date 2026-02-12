const { Router } = require("express");
const { body } = require("express-validator");
const { register, login, me, logout, forgotPassword, googleLogin } = require("../controllers/authController");
const { authRequired } = require("../middleware/authMiddleware");

const router = Router();

router.post(
  "/signup",
  [
    body("email").isEmail().withMessage("Valid email required").normalizeEmail(),
    body("password").isLength({ min: 8 }).withMessage("Password must be ≥ 8 chars"),
    body("fullName").optional().trim().isLength({ min: 2 }),
    body("firstName").optional().trim().isLength({ min: 1 }),
    body("lastName").optional().trim().isLength({ min: 1 }),
    body("role").optional().isIn(["student", "teacher", "admin"]),
  ],
  register
);

router.post(
  "/signin",
  [
    body("email").isEmail().withMessage("Valid email required").normalizeEmail(),
    body("password").notEmpty().withMessage("Password required"),
  ],
  login
);

router.post(
  "/forgot-password",
  [
    body("email").isEmail().withMessage("Valid email required").normalizeEmail(),
  ],
  forgotPassword
);

router.post("/google", googleLogin);

router.get("/me", authRequired, me);
router.post("/logout", authRequired, logout);

module.exports = router;
