const Notifications = require("../models/notification.model");

module.exports = async (req, res, next) => {
  try {
    if (!req.session || !req.session.user) {
      res.locals.notifications = [];
      res.locals.unreadCount = 0;
      return next();
    }

    const userId = req.session.user._id;

    const notifications = await Notifications.find({ userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    const unreadCount = await Notifications.countDocuments({
      userId,
      isRead: false,
    });

    res.locals.notifications = notifications;
    res.locals.unreadCount = unreadCount;

    next();
  } catch (err) {
    console.error("notificationLoader error:", err);
    next();
  }
};
