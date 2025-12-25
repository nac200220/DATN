const express = require("express");
const router = express.Router();
const controller = require("../../controllers/admin/exam.controller");
const questionController = require("../../controllers/admin/questionbank.controller"); // để dùng API phụ

router.get("/", controller.index);
router.get("/create", controller.create);
router.post("/create", controller.createPost);
router.get("/edit/:id", controller.edit);
router.post("/edit/:id", controller.editPost);
router.get("/delete/:id", controller.delete);
router.get("/by-grade/:gradeSubjectId", questionController.getByGradeSubject);
router.get(
  "/by-grade-and-package",
  controller.getQuestionBanksByGradeAndPackage
);
router.get("/start/:id", controller.startExam);
router.get("/do/:id", controller.doExam);
router.post("/submit/:id", controller.submitExam);

module.exports = router;
