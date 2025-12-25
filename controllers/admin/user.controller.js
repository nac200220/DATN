const multer = require("multer");
const path = require("path");
const User = require("../../models/user.model");
const systemConfig = require("../../config/system");
const Grade = require("../../models/grade.model");
const bcrypt = require("bcrypt");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "public/uploads/faces/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

module.exports.index = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 5;
    const skip = (page - 1) * limit;

    const search = req.query.search?.trim() || "";
    const role = req.query.role || "";

    let find = { deleted: false };

    if (search) {
      find.fullName = { $regex: search, $options: "i" };
    }

    if (role) {
      find.role = role;
    }

    const totalUsers = await User.countDocuments(find);
    const users = await User.find(find)
      .skip(skip)
      .limit(limit)
      .sort({ fullName: 1 });

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };

    res.render("admin/pages/users/index", {
      title: "Danh sách người dùng",
      users,
      user,
      search,
      role,
      currentPage: page,
      limit,
      totalPages: Math.ceil(totalUsers / limit),
    });
  } catch (err) {
    res.send(err.message);
  }
};

module.exports.create = async (req, res) => {
  const users = await User.find({ deleted: false });

  res.render("admin/pages/users/create", {
    title: "Thêm người dùng mới",
    users: users,
  });
};

module.exports.createpost = async (req, res) => {
  upload.single("faceImage")(req, res, async function (err) {
    if (err) {
      return res.render("admin/pages/users/create", {
        title: "Thêm người dùng mới",
        error: "Upload ảnh thất bại!",
      });
    }

    try {
      const { username, fullName, email, password, role, birthDate, address } =
        req.body;

      const existed = await User.findOne({ username });
      if (existed) {
        return res.render("admin/pages/users/create", {
          title: "Thêm người dùng mới",
          error: "Tên đăng nhập đã tồn tại!",
        });
      }

      if (!req.file) {
        return res.render("admin/pages/users/create", {
          title: "Thêm người dùng mới",
          error: "Vui lòng chọn ảnh đại diện!",
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const newUser = new User({
        username,
        fullName,
        email,
        password: hashedPassword,
        role,
        birthDate: birthDate || null,
        address: address || "",
        faceVector: [],
        faceImage: `/uploads/faces/${req.file.filename}`,
      });

      await newUser.save();
      res.redirect(`${systemConfig.prefixAdmin}/users`);
    } catch (error) {
      console.error(error);
      res.render("admin/pages/users/create", {
        title: "Thêm người dùng mới",
        error: "Tạo user thất bại!",
      });
    }
  });
};

module.exports.edit = async (req, res) => {
  const id = req.params.id;
  const user = await User.findOne({ deleted: false, _id: id });

  res.render("admin/pages/users/edit", {
    title: "Sửa người dùng",
    user: user,
  });
};

module.exports.editpost = async (req, res) => {
  upload.single("faceImage")(req, res, async function (err) {
    if (err) {
      return res.render("admin/pages/users/edit", {
        title: "Sửa người dùng",
        error: "Upload ảnh thất bại!",
      });
    }

    try {
      const id = req.params.id;
      const { username, fullName, email, role, birthDate, address, password } =
        req.body;

      let updateData = {
        username,
        fullName,
        email,
        role,
        birthDate: birthDate || null,
        address: address || "",
      };

      if (password && password.trim() !== "") {
        updateData.password = await bcrypt.hash(password, 10);
      }

      if (req.file) {
        updateData.faceImage = `/uploads/faces/${req.file.filename}`;
      }

      await User.updateOne({ _id: id }, updateData);
      res.redirect(`${systemConfig.prefixAdmin}/users`);
    } catch (error) {
      console.error(error);
      res.render("admin/pages/users/edit", {
        title: "Sửa người dùng",
        error: "Cập nhật thất bại!",
      });
    }
  });
};

module.exports.delete = async (req, res) => {
  try {
    const id = req.params.id;
    await User.updateOne({ _id: id }, { deleted: true, deletedAt: new Date() });
    res.redirect(req.get("referer"));
  } catch (error) {
    console.error(error);
    res.status(500).send("Có lỗi xảy ra khi xóa người dùng.");
  }
};

module.exports.login = (req, res) => {
  res.render("auth/login", { title: "Đăng nhập" });
};

module.exports.loginPost = async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({
      username,
      deleted: false,
    });

    if (!user) {
      return res.render("auth/login", {
        title: "Đăng nhập",
        error: "Sai tên đăng nhập hoặc mật khẩu!",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.render("auth/login", {
        title: "Đăng nhập",
        error: "Sai tên đăng nhập hoặc mật khẩu!",
      });
    }

    req.session.user = {
      id: user._id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      faceImage: user.faceImage,
      plan: user.plan || "free",
      planExpireAt: user.planExpireAt || null,
    };
    req.session.gradeId = user.gradeId || null;
    if (user.role === "admin") {
      return res.redirect("/admin/users");
    } else {
      return res.redirect("/client");
    }
  } catch (error) {
    console.error(error);
    res.render("auth/login", {
      title: "Đăng nhập",
      error: "Đã xảy ra lỗi, vui lòng thử lại!",
    });
  }
};

module.exports.logout = (req, res) => {
  req.session.destroy();
  res.redirect("/login");
};

module.exports.register = async (req, res) => {
  const grades = await Grade.find();
  res.render("auth/register", { title: "Đăng ký", grades });
};

module.exports.registerPost = [
  upload.single("faceImage"),
  async (req, res) => {
    try {
      const {
        username,
        fullName,
        email,
        password,
        birthDate,
        address,
        gradeId,
      } = req.body;

      if (!req.file) {
        return res.render("auth/register", {
          title: "Đăng ký",
          error: "Vui lòng chọn ảnh để làm avatar!",
        });
      }

      const existedUser = await User.findOne({
        $or: [{ username }, { email }],
      });

      if (existedUser) {
        return res.render("auth/register", {
          title: "Đăng ký",
          error: "Tên đăng nhập hoặc email đã tồn tại!",
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const newUser = new User({
        username,
        fullName,
        email,
        password: hashedPassword,
        birthDate: birthDate || null,
        address,
        gradeId,
        faceVector: [],
        faceImage: `/uploads/faces/${req.file.filename}`,
      });

      await newUser.save();
      res.redirect("/login");
    } catch (err) {
      console.error(err);
      res.render("auth/register", {
        title: "Đăng ký",
        error: "Đăng ký thất bại, vui lòng thử lại!",
      });
    }
  },
];
