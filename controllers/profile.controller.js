const User = require("../models/user.model");
const bcrypt = require("bcrypt");
const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "public/uploads/faces/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

module.exports.adminIndex = async (req, res) => {
  const user = await User.findById(req.session.user.id);

  res.render("admin/pages/profile/index", {
    title: "Hồ sơ quản trị",
    action: "/admin/profile",
    user,
  });
};

module.exports.clientIndex = async (req, res) => {
  const user = await User.findById(req.session.user.id).populate("gradeId");

  res.render("client/pages/profile/index", {
    title: "Thông tin cá nhân",
    action: "/client/profile",
    user,
  });
};

module.exports.updateProfile = async (req, res) => {
  upload.single("faceImage")(req, res, async function (err) {
    if (err) {
      return renderError(req, res, "Upload ảnh thất bại!");
    }

    try {
      const userId = req.session.user.id;
      const { fullName, email, password, birthDate, address } = req.body;

      let updateData = {
        fullName,
        email,
        birthDate: birthDate || null,
        address,
      };

      if (password && password.trim() !== "") {
        updateData.password = await bcrypt.hash(password, 10);
      }

      if (req.file) {
        updateData.faceImage = `/uploads/faces/${req.file.filename}`;
      }

      await User.updateOne({ _id: userId }, updateData);

      const updatedUser = await User.findById(userId);

      req.session.user = {
        id: updatedUser._id,
        username: updatedUser.username,
        fullName: updatedUser.fullName,
        role: req.session.user.role,
        faceImage: updatedUser.faceImage,
        plan: updatedUser.plan || "free",
        planExpireAt: updatedUser.planExpireAt || null,
      };

      if (req.session.user.role === "admin") {
        return res.redirect("/admin/users");
      }
      res.redirect("/client");
    } catch (error) {
      console.error(error);
      renderError(req, res, "Cập nhật thông tin thất bại!");
    }
  });
};

async function renderError(req, res, message) {
  const user = await User.findById(req.session.user.id);

  const isAdmin = req.session.user.role === "admin";

  const view = isAdmin
    ? "admin/pages/profile/index"
    : "client/pages/profile/index";

  res.render(view, {
    title: isAdmin ? "Hồ sơ quản trị" : "Thông tin cá nhân",
    user,
    error: message,
    action: isAdmin ? "/admin/profile" : "/client/profile",
  });
}
