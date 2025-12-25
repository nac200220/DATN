const express = require("express");
const router = express.Router();
const controller = require("../../controllers/admin/subject.controller");

router.get("/", controller.index);
router.get("/create", controller.create);
router.post("/create", controller.createpost);
router.get("/edit/:id", controller.edit);
router.patch("/edit/:id", controller.editpost);
router.get("/delete/:id", controller.delete);

module.exports = router;
