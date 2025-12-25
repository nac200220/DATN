const cron = require("node-cron");
const Users = require("../models/user.model");

cron.schedule("0 0 * * *", async () => {
  const now = new Date();

  await Users.updateMany(
    { planExpireAt: { $lte: now }, plan: { $ne: "free" } },
    {
      $set: {
        plan: "free",
        planExpireAt: null,
      },
    }
  );

  console.log("Đã cập nhật user hết hạn gói về FREE");
});
