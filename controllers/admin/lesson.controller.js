const Lessons = require("../../models/lesson.model");
const GradeSubject = require("../../models/grade_subject.model");

// ================== LIST ====================
// module.exports.index = async (req, res) => {
//   try {
//     const lessons = await Lessons.find({ deleted: false })
//       .populate({
//         path: "gradeSubjectId",
//         populate: [{ path: "gradeId" }, { path: "subjectId" }],
//       })
//       .sort({ createdAt: -1 });

//     const user = req.session.user || {
//       fullName: "Người dùng",
//       faceImage: "/assets/img/avatar.jpg",
//     };

//     res.render("admin/pages/lessons/index", {
//       title: "Danh sách bài học",
//       lessons,
//       prefixadmin: "/admin",
//       user,
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send("Server Error");
//   }
// };

// ================== LIST + SEARCH + FILTER + PAGINATION ====================
module.exports.index = async (req, res) => {
  try {
    const { search = "", gradeSubjectId = "", page = 1 } = req.query;
    const limit = 3;
    const currentPage = parseInt(page);

    const filter = { deleted: false };

    if (search) {
      filter.name = { $regex: search, $options: "i" };
    }

    if (gradeSubjectId) {
      filter.gradeSubjectId = gradeSubjectId;
    }

    const totalLessons = await Lessons.countDocuments(filter);

    const lessons = await Lessons.find(filter)
      .populate({
        path: "gradeSubjectId",
        populate: [{ path: "gradeId" }, { path: "subjectId" }],
      })
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * limit)
      .limit(limit);

    const gradeSubjects = await GradeSubject.find({ deleted: false })
      .populate("gradeId")
      .populate("subjectId");

    const totalPages = Math.ceil(totalLessons / limit);

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };

    res.render("admin/pages/lessons/index", {
      title: "Danh sách bài học",
      lessons,
      gradeSubjects,
      search,
      gradeSubjectId,
      currentPage,
      totalPages,
      limit,
      prefixadmin: "/admin",
      user,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
};

module.exports.create = async (req, res) => {
  const gradeSubjects = await GradeSubject.find()
    .populate("gradeId")
    .populate("subjectId");

  const user = req.session.user || {
    fullName: "Người dùng",
    faceImage: "/assets/img/avatar.jpg",
  };

  res.render("admin/pages/lessons/create", {
    title: "Thêm bài học",
    gradeSubjects,
    prefixadmin: "/admin",
    user,
  });
};

module.exports.createPost = async (req, res) => {
  try {
    await Lessons.create(req.body);
    res.redirect("/admin/lessons");
  } catch (err) {
    console.error(err);
    res.status(500).send("Lỗi tạo bài học");
  }
};

module.exports.edit = async (req, res) => {
  const lesson = await Lessons.findById(req.params.id);
  const gradeSubjects = await GradeSubject.find()
    .populate("gradeId")
    .populate("subjectId");

  const user = req.session.user || {
    fullName: "Người dùng",
    faceImage: "/assets/img/avatar.jpg",
  };
  res.render("admin/pages/lessons/edit", {
    title: "Sửa bài học",
    lesson,
    gradeSubjects,
    user,
    prefixadmin: "/admin",
  });
};

module.exports.editPost = async (req, res) => {
  await Lessons.updateOne({ _id: req.params.id }, req.body);
  res.redirect("/admin/lessons");
};

module.exports.delete = async (req, res) => {
  await Lessons.updateOne(
    { _id: req.params.id },
    { deleted: true, deletedAt: new Date() }
  );
  res.redirect("/admin/lessons");
};

module.exports.getLessonsByGradeSubject = async (req, res) => {
  try {
    const { gradeSubjectId } = req.params;

    const lessons = await Lessons.find({
      gradeSubjectId: gradeSubjectId,
      deleted: false,
    });

    res.json(lessons);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi khi lấy bài học" });
  }
};
