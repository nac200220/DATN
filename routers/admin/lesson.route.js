const express = require("express");
const router = express.Router();
const controller = require("../../controllers/admin/lesson.controller");

router.get("/", controller.index);
router.get("/create", controller.create);
router.post("/create", controller.createPost);
router.get("/edit/:id", controller.edit);
router.patch("/edit/:id", controller.editPost);
router.get("/delete/:id", controller.delete);
router.get("/:gradeSubjectId", controller.getLessonsByGradeSubject);

module.exports = router;
