const controller = require("../../controllers/admin/user.controller.js");
const loginRouter = require("./login.route.js");
const registerRouter = require("./register.route.js");
const logoutRouter = require("./logout.route.js");

module.exports = (app) => {
  app.use("/login", loginRouter);
  app.use("/register", registerRouter);
  app.use("/logout", logoutRouter);
};
