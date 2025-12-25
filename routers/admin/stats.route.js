const express = require("express");
const router = express.Router();

const userStatsCtrl = require("../../controllers/admin/adminUserStats.controller");
const examStatsCtrl = require("../../controllers/admin/adminExamStats.controller");

router.get("/users", userStatsCtrl.userStats);
router.get("/exams", examStatsCtrl.examStats);

module.exports = router;
