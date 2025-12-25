// const express = require("express");
// const methodOverride = require("method-override");
// const bodyParser = require("body-parser");
// const flash = require("express-flash");
// const cookieParser = require("cookie-parser");
// const session = require("express-session");
// const path = require("path");

// //const router = require("./routers/client/index.route");
// const routeradmin = require("./routers/admin/index.route.js");
// const routerlogin = require("./routers/login/index.route.js");
// const routerclient = require("./routers/client/index.route.js");

// const systemConfig = require("./config/system.js");

// require("dotenv").config();

// app.use(
//   session({
//     secret: process.env.SESSION_SECRET, // lấy từ .env
//     resave: false,
//     saveUninitialized: true,
//     cookie: { secure: false }, // true nếu dùng HTTPS
//   })
// );

// const database = require("./config/database");
// database.connect();

// const app = express();
// const port = process.env.PORT;
// app.set("views", "./views");
// app.set("view engine", "pug");

// app.use(bodyParser.urlencoded({ extended: false }));

// app.use(methodOverride("_method"));

// app.locals.prefixadmin = systemConfig.prefixAdmin; // tạo biến toàn cục
// app.locals.prefixclient = systemConfig.prefixClient; // tạo biến toàn cục

// app.use(express.static("public"));

// //flash
// app.use(cookieParser("flash"));
// //app.use(session({ cookie: { maxAge: 60000 } }));
// app.use(flash());

// app.use(
//   "/tinymce",
//   express.static(path.join(__dirname, "node_modules", "tinymce"))
// );

// //router(app);
// routeradmin(app);
// routerlogin(app);
// routerclient(app);

// app.listen(port);
// //SPA: chỉ load phần thay đổi
// //MPS: load lại toàn bộ

const express = require("express");
const app = express();
const methodOverride = require("method-override");
const bodyParser = require("body-parser");
const flash = require("express-flash");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const path = require("path");
const open = require("open").default;
const { checkPlanExpire } = require("./middlewares/auth");
require("./cron/planExpire.js");
require("dotenv").config();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const routeradmin = require("./routers/admin/index.route.js");
const routerlogin = require("./routers/login/index.route.js");
const routerclient = require("./routers/client/index.route.js");
const systemConfig = require("./config/system.js");
const database = require("./config/database");
database.connect();

app.set("views", "./views");
app.set("view engine", "pug");

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false },
  })
);

app.use(bodyParser.urlencoded({ extended: false }));
app.use(methodOverride("_method"));
app.use(cookieParser("flash"));
app.use(flash());

app.use((req, res, next) => {
  req.user = req.session.user || null;
  res.locals.user = req.user;
  next();
});

app.use(checkPlanExpire);
app.use(require("./middlewares/notificationLoader"));

app.locals.prefixadmin = systemConfig.prefixAdmin;
app.locals.prefixclient = systemConfig.prefixClient;

app.use(express.static("public"));
app.use(
  "/tinymce",
  express.static(path.join(__dirname, "node_modules", "tinymce"))
);

routeradmin(app);
routerlogin(app);
routerclient(app);

const port = process.env.PORT;
app.listen(port);
// app.listen(port, () => {
//   console.log(`Server chạy tại http://localhost:${port}/login`);
//   open(`http://localhost:${port}/login`);
// });
