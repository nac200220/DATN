const express = require("express");
const router = express.Router();
const controller = require("../../controllers/admin/question.controller");
const uploadQuestion = require("../../middlewares/uploadQuestion");

router.get("/", controller.index);
router.get("/create", controller.create);
//router.post("/create", controller.createpost);
router.post(
  "/create",
  uploadQuestion.fields([
    { name: "questionImage", maxCount: 1 },
    { name: "optionAImage", maxCount: 1 },
    { name: "optionBImage", maxCount: 1 },
    { name: "optionCImage", maxCount: 1 },
    { name: "optionDImage", maxCount: 1 },
    { name: "subQuestionImage0", maxCount: 1 },
    { name: "subQuestionImage1", maxCount: 1 },
    { name: "subQuestionImage2", maxCount: 1 },
    { name: "subQuestionImage3", maxCount: 1 },
  ]),
  controller.createpost
);
router.get("/edit/:id", controller.edit);
router.patch("/edit/:id", controller.editpost);
router.get("/delete/:id", controller.delete);
router.get("/detail/:id", controller.detail);

module.exports = router;
