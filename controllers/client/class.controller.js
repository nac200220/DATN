const Grade = require("../../models/grade.model");
const User = require("../../models/user.model");
const Notifications = require("../../models/notification.model");

module.exports.showForm = async (req, res) => {
  try {
    const grades = await Grade.find();
    res.render("client/pages/class/select-class", { grades });
  } catch (err) {
    console.error(err);
    res.status(500).send("Lỗi tải danh sách lớp");
  }
};

module.exports.saveClass = (req, res) => {
  const { classLevel } = req.body;

  req.session.gradeId = classLevel;

  req.session.save((err) => {
    if (err) console.error("Lỗi lưu session:", err);
    res.redirect("/client");
  });
};

module.exports.changeGradeForm = async (req, res) => {
  try {
    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/default-avatar.png",
    };
    const grades = await Grade.find({ deleted: false });
    res.render("client/pages/class/change", {
      pageTitle: "Chọn lớp",
      grades,
      user,
      currentPath: req.originalUrl,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Lỗi tải form chọn lớp");
  }
};

// module.exports.changeGrade = (req, res) => {
//   const { gradeId } = req.body;
//   if (!gradeId) {
//     return res.redirect("/client/class/change");
//   }

//   req.session.gradeId = gradeId;
//   res.redirect("/client/subjects");
// };

module.exports.changeGrade = async (req, res) => {
  try {
    const { gradeId } = req.body;
    const userId = req.session.user.id;

    if (!gradeId) {
      return res.redirect("/client/class/change");
    }

    const user = await User.findById(userId);

    if (user.gradeId.toString() === gradeId) {
      return res.redirect("/client/subjects");
    }
    const wasPaidPlan = user.plan !== "free";

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        gradeId,
        plan: "free",
        planExpireAt: null,
      },
      { new: true }
    );

    req.session.gradeId = gradeId;
    req.session.user.plan = "free";
    req.session.user.planExpireAt = null;

    if (wasPaidPlan) {
      try {
        await Notifications.create({
          userId: userId,
          type: "cancelled",
          expireAt: new Date(),
          message:
            "Gói học của bạn đã bị hủy do thay đổi lớp. Hệ thống chuyển về gói FREE.",
        });
      } catch (err) {
        if (err.code !== 11000) {
          throw err;
        }
      }
    }

    res.redirect("/client/subjects");
  } catch (err) {
    console.error(err);
    res.status(500).send("Lỗi khi đổi lớp");
  }
};
