const express = require("express");
const router = express.Router();
const controller = require("../../controllers/admin/questionbank.controller");
const questionController = require("../../controllers/admin/question.controller"); // để dùng API phụ
const multer = require("multer");
const upload = multer({ dest: "uploads/" });

router.get("/", controller.index);
router.get("/create", controller.create);
router.post("/create", controller.createPost);
router.get("/edit/:id", controller.edit);
router.post("/edit/:id", controller.editPost);
router.get("/delete/:id", controller.delete);
router.get("/detail/:id", controller.detail);
router.get("/upload", controller.uploadForm);
router.post("/uploadWord", upload.single("file"), controller.uploadWord);

router.get("/questions/byGrade/:gradeSubjectId", questionController.getByGrade);

module.exports = router;
