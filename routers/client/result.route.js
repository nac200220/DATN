const express = require("express");
const router = express.Router();
const historyController = require("../../controllers/client/result.controller");

router.get("/", historyController.index);
router.get("/detail/:id", historyController.detail);

module.exports = router;
