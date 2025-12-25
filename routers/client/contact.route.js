const express = require("express");
const router = express.Router();

const contactController = require("../../controllers/client/contact.controller");
const geminiController = require("../../controllers/client/gemini.controller");

router.get("/", contactController.index);

router.post("/chat", geminiController.chat);

module.exports = router;
