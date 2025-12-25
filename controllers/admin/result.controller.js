const ExamResults = require("../../models/examresult.model");
const Users = require("../../models/user.model");
const Exams = require("../../models/exam.model");
const GradeSubject = require("../../models/grade_subject.model");

module.exports.index = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const skip = (page - 1) * limit;

    const search = req.query.search || "";
    const gradeSubjectId = req.query.gradeSubjectId || "";
    const minScore = req.query.minScore || "";
    const maxScore = req.query.maxScore || "";

    let find = {};

    if (search) {
      const users = await Users.find({
        fullName: { $regex: search, $options: "i" },
      }).select("_id");

      const exams = await Exams.find({
        name: { $regex: search, $options: "i" },
      }).select("_id");

      find.$or = [{ userId: { $in: users } }, { examId: { $in: exams } }];
    }

    if (gradeSubjectId) {
      const exams = await Exams.find({ gradeSubjectId }).select("_id");
      find.examId = { $in: exams };
    }

    if (minScore || maxScore) {
      find.totalScore = {};
      if (minScore) find.totalScore.$gte = Number(minScore);
      if (maxScore) find.totalScore.$lte = Number(maxScore);
    }

    const total = await ExamResults.countDocuments(find);
    const totalPages = Math.ceil(total / limit);

    const results = await ExamResults.find(find)
      .populate({
        path: "examId",
        populate: {
          path: "gradeSubjectId",
          populate: [
            { path: "gradeId", select: "gradeName" },
            { path: "subjectId", select: "subjectName" },
          ],
        },
      })
      .populate("userId", "fullName email")
      .sort({ submittedAt: -1 })
      .skip(skip)
      .limit(limit);

    const gradeSubjects = await GradeSubject.find({ deleted: false })
      .populate("gradeId", "gradeName")
      .populate("subjectId", "subjectName");

    const user = req.session.user;

    res.render("admin/pages/results/index", {
      title: "Kết quả bài thi",
      prefixadmin: "/admin",
      results,
      gradeSubjects,
      search,
      gradeSubjectId,
      minScore,
      maxScore,
      currentPage: page,
      totalPages,
      user,
    });
  } catch (err) {
    console.log("Lỗi lấy danh sách kết quả:", err);
    res.status(500).send("Lỗi lấy kết quả");
  }
};

module.exports.detail = async (req, res) => {
  try {
    const resultId = req.params.id;

    const examResult = await ExamResults.findById(resultId)
      .populate("examId")
      .populate("userId", "fullName")
      .lean();

    if (!examResult) return res.status(404).send("Không tìm thấy kết quả");

    const exam = examResult.examId;
    const users = examResult.userId;
    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };

    res.render("admin/pages/results/detail", { examResult, exam, users, user });
  } catch (error) {
    console.error(error);
    res.status(500).send("Lỗi tải chi tiết kết quả");
  }
};
