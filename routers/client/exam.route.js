const express = require("express");
const router = express.Router();
const controller = require("../../controllers/client/exam.controller");
const questionController = require("../../controllers/admin/questionbank.controller");

router.get("/start/:id", controller.startExam);
router.get("/do/:id", controller.doExam);
router.post("/submit/:id", controller.submitExam);

module.exports = router;
