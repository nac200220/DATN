const express = require("express");
const router = express.Router();
const notificationController = require("../../controllers/client/notification.controller");
const auth = require("../../middlewares/auth");

router.get("/", auth.requireLogin, notificationController.getNotifications);

router.get("/read/:id", auth.requireLogin, notificationController.markAsRead);

module.exports = router;
