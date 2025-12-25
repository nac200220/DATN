// const express = require("express");
// const router = express.Router();
// const vnpController = require("../../controllers/client/vnp.controller");

// router.get("/card", vnpController.showCardForm);
// router.post("/card", vnpController.processCardForm);

// router.get("/otp", vnpController.showOtpForm);
// router.post("/otp", vnpController.processOtp);

// router.get("/result", vnpController.paymentResult);

// module.exports = router;

// routers/client/vnp.route.js
const express = require("express");
const router = express.Router();
const vnpController = require("../../controllers/client/vnp.controller");
const { ensureAuthenticated } = require("../../middlewares/auth");

router.get("/card", ensureAuthenticated, vnpController.showCardForm);
router.post("/card", ensureAuthenticated, vnpController.processCardForm);

router.get("/otp", ensureAuthenticated, vnpController.showOtpForm);
router.post("/otp", ensureAuthenticated, vnpController.processOtp);

router.get("/result", ensureAuthenticated, vnpController.paymentResult);

module.exports = router;
