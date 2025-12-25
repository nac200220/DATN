const Notifications = require("../../models/notification.model");

module.exports = {
  getNotifications: async (req, res) => {
    try {
      const userId = req.session.user.id;

      const notifications = await Notifications.find({ userId }).sort({
        createdAt: -1,
      });

      res.render("client/pages/notifications/index", {
        title: "Thông báo",
        notifications,
        user: req.session.user,
      });
    } catch (err) {
      console.log(err);
      res.send("Lỗi server!");
    }
  },

  markAsRead: async (req, res) => {
    try {
      const userId = req.session.user.id;

      await Notifications.updateOne(
        { _id: req.params.id, userId },
        { isRead: true }
      );

      res.redirect("/client/notifications");
    } catch (err) {
      console.log(err);
      res.send("Lỗi server!");
    }
  },
};
