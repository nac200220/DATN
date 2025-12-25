const express = require("express");
const router = express.Router();
const controller = require("../../controllers/admin/adminmenu.controller");

router.get("/", controller.index);
router.get("/create", controller.create);
router.post("/create", controller.createPost);
router.get("/edit/:id", controller.edit);
router.post("/edit/:id", controller.editPost);
router.get("/delete/:id", controller.delete);

module.exports = router;
