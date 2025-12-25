const GradeSubject = require("../../models/grade_subject.model");
const Subjects = require("../../models/subject.model");
const Exams = require("../../models/exam.model");
const PLAN_ACCESS = {
  free: ["free"],
  pro: ["free", "pro"],
  vip: ["free", "pro", "vip"],
};
module.exports.index = async (req, res) => {
  try {
    const gradeId = req.query.gradeId || req.session.gradeId;

    if (!gradeId) {
      return res.redirect("/client/classes");
    }
    req.session.gradeId = gradeId;

    const gradeSubjects = await GradeSubject.find({ gradeId, deleted: false })
      .populate("subjectId")
      .exec();

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/default-avatar.png",
    };

    const subjects = gradeSubjects.map((gs) => gs.subjectId);
    res.render("client/pages/subjects/index", {
      subjects,
      user,
      currentPath: req.originalUrl,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Lỗi tải môn học");
  }
};

module.exports.detail = async (req, res) => {
  try {
    const subjectId = req.params.id;
    const gradeId = req.session.gradeId;

    req.session.subjectId = subjectId;
    const gradeSubject = await GradeSubject.findOne({
      gradeId: gradeId,
      subjectId: subjectId,
      deleted: false,
    });

    if (!gradeSubject) {
      return res.render("client/pages/subjects/detail", {
        subject: null,
        exams: [],
        message: "Không tìm thấy môn học cho lớp này.",
      });
    }
    const userPlan = req.session.user?.plan || "free";
    const allowLevels = PLAN_ACCESS[userPlan];
    const exams = await Exams.find({
      gradeSubjectId: gradeSubject._id,
      packageLevel: { $in: allowLevels },
      deleted: false,
    });

    const subject = await Subjects.findById(subjectId);
    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/default-avatar.png",
    };

    res.render("client/pages/subjects/detail", {
      subject,
      exams,
      user,
      message: exams.length ? null : "Chưa có bài thi nào cho môn học này.",
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Lỗi khi tải chi tiết môn học");
  }
};
