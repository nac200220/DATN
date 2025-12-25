const cron = require("node-cron");
const Users = require("../models/user.model");
const { checkAndHandlePlan } = require("../services/planExpire.service");

cron.schedule("* * * * *", async () => {
  try {
    const users = await Users.find({ planExpireAt: { $ne: null } });

    for (const user of users) {
      await checkAndHandlePlan(user);
    }
  } catch (err) {
    console.error("Cron planExpire error:", err);
  }
});

console.log("Cron planExpire đã được khởi chạy...");
