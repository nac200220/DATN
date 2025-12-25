const Users = require("../../models/user.model");

exports.userStats = async (req, res) => {
  const students = await Users.find({ role: "student" }).lean();

  const counts = await Users.aggregate([
    { $match: { role: "student" } },
    {
      $group: {
        _id: "$plan",
        total: { $sum: 1 },
      },
    },
  ]);

  const data = {
    free: counts.find((c) => c._id === "free")?.total || 0,
    pro: counts.find((c) => c._id === "pro")?.total || 0,
    vip: counts.find((c) => c._id === "vip")?.total || 0,
    total: students.length,
  };

  const today = new Date();
  const weekLater = new Date();
  weekLater.setDate(today.getDate() + 7);

  const expiring = await Users.find({
    role: "student",
    plan: { $in: ["pro", "vip"] },
    planExpireAt: { $gte: today, $lte: weekLater },
  }).lean();

  res.render("admin/pages/stats/user-stats", {
    data,
    students,
    expiring,
    user: req.session.user,
  });
};
