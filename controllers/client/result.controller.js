const Exams = require("../../models/exam.model");
const Results = require("../../models/examresult.model");

module.exports.index = async (req, res) => {
  try {
    const userId = req.session.user.id;

    const histories = await Results.find({ userId })
      .populate("examId")
      .sort({ submittedAt: -1 })
      .exec();

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/default-avatar.png",
    };

    res.render("client/pages/result/index", {
      pageTitle: "Lịch sử làm bài",
      histories,
      user,
      currentPath: req.originalUrl,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Lỗi khi tải lịch sử làm bài");
  }
};

module.exports.detail = async (req, res) => {
  try {
    const resultId = req.params.id;

    const examResult = await Results.findById(resultId)
      .populate("examId")
      .lean();

    if (!examResult) return res.status(404).send("Không tìm thấy kết quả");

    const exam = examResult.examId;

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };

    res.render("client/pages/result/detail", { examResult, exam, user });
  } catch (error) {
    console.error(error);
    res.status(500).send("Lỗi tải chi tiết kết quả");
  }
};
