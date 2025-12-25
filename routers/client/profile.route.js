const express = require("express");
const router = express.Router();
const profileController = require("../../controllers/profile.controller");

router.get("/", profileController.clientIndex);
router.post("/", profileController.updateProfile);

module.exports = router;
