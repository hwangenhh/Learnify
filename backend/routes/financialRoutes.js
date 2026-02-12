const express = require("express");
const router = express.Router();
const financialController = require("../controllers/financialController");
const { requireRole } = require("../middleware/authMiddleware");

// All routes here require Admin role
router.use(requireRole('admin'));

router.get("/stats", financialController.getStats);
router.get("/withdrawals", financialController.listWithdrawals);
router.post("/withdrawals/process", financialController.processWithdrawal);
router.get("/settings", financialController.getSettings);
router.post("/settings", financialController.updateSetting);

module.exports = router;
