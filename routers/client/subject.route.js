const express = require("express");
const router = express.Router();
const controller = require("../../controllers/client/subject.controller");

router.get("/", controller.index);
router.get("/:id", controller.detail);

module.exports = router;
