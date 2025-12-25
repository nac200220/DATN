const Users = require("../models/user.model");
const Notifications = require("../models/notification.model");

module.exports.checkAndHandlePlan = async (user) => {
  if (!user.planExpireAt) return;

  const now = new Date();
  const expireAt = new Date(user.planExpireAt);

  const remindAt = new Date(expireAt);
  remindAt.setDate(remindAt.getDate() - 7);

  if (now >= remindAt && now < expireAt && user.plan !== "free") {
    try {
      await Notifications.create({
        userId: user._id,
        type: "expire_remind",
        expireAt,
        message: `Gói ${user.plan.toUpperCase()} của bạn sẽ hết hạn vào ngày ${expireAt.toLocaleDateString(
          "vi-VN"
        )}`,
      });
    } catch (err) {
      if (err.code === 11000) {
      } else {
        throw err;
      }
    }
  }

  if (now >= expireAt && user.plan !== "free") {
    await Users.findByIdAndUpdate(user._id, {
      plan: "free",
      planExpireAt: null,
    });

    try {
      await Notifications.create({
        userId: user._id,
        type: "expired",
        expireAt,
        message: "Gói của bạn đã hết hạn, hệ thống chuyển về FREE",
      });
    } catch (err) {
      if (err.code === 11000) {
      } else {
        throw err;
      }
    }
  }
};
