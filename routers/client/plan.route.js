// const express = require("express");
// const router = express.Router();

// const planController = require("../../controllers/client/plan.controller");
// const { ensureAuthenticated } = require("../../middlewares/auth");

// // Hiển thị 2 gói
// router.get("/", ensureAuthenticated, planController.listPlans);

// // Hiển thị chi tiết + QR
// router.get("/:plan", ensureAuthenticated, planController.showPlan);

// // Nếu muốn có API mua
// // router.post("/buy", ensureAuthenticated, planController.startPurchase);

// module.exports = router;

const express = require("express");
const router = express.Router();

const planController = require("../../controllers/client/plan.controller");
const { requireLogin } = require("../../middlewares/auth");

// Hiển thị 2 gói
router.get("/", requireLogin, planController.listPlans);

// Hiển thị chi tiết + QR
router.get("/:plan", planController.showPlan);
router.get("/:plan/checkout", planController.checkout);

module.exports = router;
