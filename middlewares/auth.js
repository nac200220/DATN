module.exports.requireLogin = (req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.redirect("/login");
  }
  next();
};

module.exports.ensureAuthenticated = module.exports.requireLogin;

module.exports.requireAdmin = (req, res, next) => {
  if (!req.session || !req.session.user || req.session.user.role !== "admin") {
    return res.status(403).send("Bạn không có quyền truy cập.");
  }
  next();
};

module.exports.requirePlan = (level) => {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.redirect("/login?error=Bạn cần đăng nhập để tiếp tục");
    }

    const userPlan = req.session.user.plan;

    const levels = ["free", "pro", "vip"];
    const requiredIdx = levels.indexOf(level);
    const userIdx = levels.indexOf(userPlan);

    if (userIdx < requiredIdx) {
      return res.render("client/plan/upgrade", {
        message: `Tính năng này yêu cầu gói ${level.toUpperCase()}`,
      });
    }

    next();
  };
};

module.exports.checkPlanExpire = async (req, res, next) => {
  if (!req.session?.user?.id) return next();

  const Users = require("../models/user.model");
  const freshUser = await Users.findById(req.session.user.id).select(
    "plan planExpireAt fullName faceImage role"
  );

  if (!freshUser) {
    req.session.destroy();
    return res.redirect("/login");
  }

  req.session.user.plan = freshUser.plan;
  req.session.user.planExpireAt = freshUser.planExpireAt;
  res.locals.user = req.session.user;

  next();
};
