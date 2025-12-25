const express = require("express");
const router = express.Router();
const controller = require("../../controllers/admin/user.controller");

router.get("/", controller.register);
router.post("/", controller.registerPost);

module.exports = router;
