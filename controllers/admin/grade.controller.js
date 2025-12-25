const Grade = require("../../models/grade.model");
const systemConfig = require("../../config/system");

module.exports.index = async (req, res) => {
  try {
    const { search = "", page = 1 } = req.query;
    const limit = 5;
    const currentPage = parseInt(page);

    let filter = { deleted: false };

    if (search) {
      filter.gradeName = { $regex: search, $options: "i" };
    }

    const totalGrades = await Grade.countDocuments(filter);

    const grades = await Grade.find(filter)

      .skip((currentPage - 1) * limit)
      .limit(limit);

    const totalPages = Math.ceil(totalGrades / limit);

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };

    res.render("admin/pages/grades/index", {
      title: "Danh sách lớp học",
      grades,
      search,
      currentPage,
      totalPages,
      limit,
      prefixadmin: systemConfig.prefixAdmin,
      user,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
};

module.exports.create = async (req, res) => {
  let find = {
    deleted: false,
  };
  const user = req.session.user || {
    fullName: "Người dùng",
    faceImage: "/assets/img/avatar.jpg",
  };

  const grade = await Grade.find(find);
  res.render("admin/pages/grades/create", {
    title: "Thêm lớp mới",
    grades: grade,
    user: user,
  });
};

module.exports.createpost = async (req, res) => {
  const grade = new Grade(req.body);
  await grade.save();
  res.redirect(`${systemConfig.prefixAdmin}/grades`);
};

module.exports.edit = async (req, res) => {
  const id = req.params.id;
  let find = {
    deleted: false,
    _id: id,
  };

  const user = req.session.user || {
    fullName: "Người dùng",
    faceImage: "/assets/img/avatar.jpg",
  };
  const grade = await Grade.findOne(find);
  res.render("admin/pages/grades/edit", {
    title: "Sửa lớp học",
    grade: grade,
    user: user,
  });
};

module.exports.editpost = async (req, res) => {
  const id = req.params.id;
  await Grade.updateOne({ _id: id }, req.body);
  res.redirect(`${systemConfig.prefixAdmin}/grades`);
};

module.exports.delete = async (req, res) => {
  try {
    const id = req.params.id;
    await Grade.updateOne(
      { _id: id },
      { deleted: true, deletedAt: new Date() }
    );

    res.redirect(req.get("referer"));
  } catch (error) {
    console.error(error);
    res.status(500).send("Có lỗi xảy ra khi xóa người dùng.");
  }
};
