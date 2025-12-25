const Subjects = require("../../models/subject.model");
const Grades = require("../../models/grade.model");
const GradeSubject = require("../../models/grade_subject.model");
const systemConfig = require("../../config/system");

module.exports.index = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 5;
    const skip = (page - 1) * limit;

    const search = req.query.search?.trim() || "";
    const gradeFilter = req.query.grade?.trim() || "";

    const grades = await Grades.find({ deleted: false });

    let subjects = await Subjects.find({ deleted: false }).sort({
      createdAt: -1,
    });

    subjects = await Promise.all(
      subjects.map(async (subject) => {
        const gradeSubjects = await GradeSubject.find({
          subjectId: subject._id,
        }).populate("gradeId");

        const gradeNames = gradeSubjects
          .map((gs) => gs.gradeId?.gradeName?.trim())
          .filter(Boolean);

        return {
          ...subject.toObject(),
          grades: gradeNames,
        };
      })
    );

    if (search) {
      subjects = subjects.filter((s) =>
        s.subjectName.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (gradeFilter) {
      subjects = subjects.filter((s) => s.grades.includes(gradeFilter));
    }

    const totalSubjects = subjects.length;
    const totalPages = Math.ceil(totalSubjects / limit);
    const subjectsPaged = subjects.slice(skip, skip + limit);

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };

    res.render("admin/pages/subjects/index", {
      title: "Danh sách môn học",
      subjects: subjectsPaged,
      grades,
      grade: gradeFilter,
      search,
      currentPage: page,
      totalPages,
      user,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Lỗi khi hiển thị danh sách môn học.");
  }
};

module.exports.create = async (req, res) => {
  const grades = await Grades.find({ deleted: false });
  const user = req.session.user || {
    fullName: "Người dùng",
    faceImage: "/assets/img/avatar.jpg",
  };
  res.render("admin/pages/subjects/create", {
    title: "Thêm môn học mới",
    grades,
    user,
  });
};

module.exports.createpost = async (req, res) => {
  try {
    const { subjectName, description, icon, gradeId } = req.body;

    const subject = new Subjects({ subjectName, description, icon });
    await subject.save();

    if (gradeId) {
      await GradeSubject.create({
        gradeId,
        subjectId: subject._id,
      });
    }

    res.redirect(`${systemConfig.prefixAdmin}/subjects`);
  } catch (error) {
    console.error(error);
    res.status(500).send("Có lỗi xảy ra khi thêm môn học.");
  }
};

module.exports.edit = async (req, res) => {
  const id = req.params.id;
  const subject = await Subjects.findOne({ _id: id, deleted: false });
  const grades = await Grades.find({ deleted: false });

  const gradeSubjects = await GradeSubject.find({ subjectId: id });
  const gradeIds = gradeSubjects.map((gs) => gs.gradeId.toString());

  const user = req.session.user || {
    fullName: "Người dùng",
    faceImage: "/assets/img/avatar.jpg",
  };

  res.render("admin/pages/subjects/edit", {
    title: "Sửa môn học",
    subject: { ...subject.toObject(), gradeIds },
    grades,
    user,
  });
};
module.exports.editpost = async (req, res) => {
  try {
    const { subjectName, description, icon, grades } = req.body;
    const id = req.params.id;
    const gradeId = grades;

    let cleanIcon = icon.trim();

    if (!cleanIcon) {
      cleanIcon = "bi bi-book";
    } else {
      if (!cleanIcon.startsWith("bi")) {
        cleanIcon = cleanIcon.startsWith("bi-")
          ? `bi ${cleanIcon}`
          : `bi bi-${cleanIcon}`;
      }

      if (cleanIcon.startsWith("bi-")) {
        cleanIcon = `bi ${cleanIcon}`;
      }
    }

    await Subjects.findByIdAndUpdate(
      id,
      { subjectName, description, icon: cleanIcon },
      { new: true }
    );

    await GradeSubject.deleteMany({ subjectId: id });
    if (gradeId) await GradeSubject.create({ subjectId: id, gradeId });

    res.redirect("/admin/subjects");
  } catch (err) {
    console.error("Lỗi khi cập nhật môn học:", err);
    res.status(500).send("Lỗi khi cập nhật môn học");
  }
};

module.exports.delete = async (req, res) => {
  try {
    const id = req.params.id;

    await Subjects.updateOne(
      { _id: id },
      { deleted: true, deletedAt: new Date() }
    );

    await GradeSubject.updateMany(
      { subjectId: id },
      { deleted: true, deletedAt: new Date() }
    );

    res.redirect(req.get("referer"));
  } catch (error) {
    console.error("Lỗi khi xóa môn học:", error);
    res.status(500).send("Có lỗi xảy ra khi xóa môn học.");
  }
};
