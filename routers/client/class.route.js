const express = require("express");
const router = express.Router();
const controller = require("../../controllers/client/class.controller");

router.get("/", controller.showForm);
router.post("/", controller.saveClass);
router.get("/change", controller.changeGradeForm);
router.post("/change", controller.changeGrade);

module.exports = router;
