const Exams = require("../../models/exam.model");
const GradeSubject = require("../../models/grade_subject.model");
const QuestionBank = require("../../models/questionbank.model");
const Users = require("../../models/user.model");
const Questions = require("../../models/question.model");

module.exports.index = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 3;
    const skip = (page - 1) * limit;

    const { gradeSubjectId, examName } = req.query;

    const filter = { deleted: false };

    if (gradeSubjectId) {
      filter.gradeSubjectId = gradeSubjectId;
    }

    if (examName) {
      filter.examName = { $regex: examName, $options: "i" };
    }

    const totalRecords = await Exams.countDocuments(filter);

    const exams = await Exams.find(filter)
      .populate({
        path: "gradeSubjectId",
        populate: [{ path: "gradeId" }, { path: "subjectId" }],
      })
      .populate("questionBankId")
      .populate("createdBy")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const gradeSubjects = await GradeSubject.find({ deleted: false })
      .populate("gradeId")
      .populate("subjectId");

    res.render("admin/pages/exams/index", {
      prefixadmin: "/admin",
      title: "Danh sách bài thi",
      exams,
      gradeSubjects,
      query: req.query,
      pagination: {
        page,
        limit,
        totalRecords,
        totalPages: Math.ceil(totalRecords / limit),
      },
    });
  } catch (err) {
    console.error("Lỗi khi lấy danh sách bài thi:", err);
    res.status(500).send("Lỗi server");
  }
};

module.exports.create = async (req, res) => {
  try {
    const gradeSubjects = await GradeSubject.find({ deleted: false })
      .populate("gradeId")
      .populate("subjectId");

    const questionBanks = await QuestionBank.find({ deleted: false });
    const users = await Users.find({ deleted: false });

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };

    res.render("admin/pages/exams/create", {
      prefixadmin: "/admin",
      gradeSubjects,
      questionBanks,
      users,
      user,
    });
  } catch (error) {
    console.error("Lỗi khi tải trang tạo bài thi:", error);
    res.status(500).send("Lỗi khi tải trang tạo bài thi");
  }
};

module.exports.createPost = async (req, res) => {
  try {
    const data = req.body;

    await Exams.create({
      examName: data.examName,
      gradeSubjectId: data.gradeSubjectId,
      packageLevel: data.packageLevel,
      questionBankId: data.questionBankId,
      duration: data.duration,

      numMultipleChoice: data.numMultipleChoice,
      numTrueFalse: data.numTrueFalse,
      numShortAnswer: data.numShortAnswer,

      multipleChoiceLevels: {
        nhanbiet: data.mcLevels_nhanbiet || 0,
        thonghieu: data.mcLevels_thonghieu || 0,
        vandung: data.mcLevels_vandung || 0,
        vandunghcao: data.mcLevels_vandunghcao || 0,
      },

      trueFalseLevels: {
        nhanbiet: data.tfLevels_nhanbiet || 0,
        thonghieu: data.tfLevels_thonghieu || 0,
        vandung: data.tfLevels_vandung || 0,
        vandunghcao: data.tfLevels_vandunghcao || 0,
      },

      shortAnswerLevels: {
        nhanbiet: data.saLevels_nhanbiet || 0,
        thonghieu: data.saLevels_thonghieu || 0,
        vandung: data.saLevels_vandung || 0,
        vandunghcao: data.saLevels_vandunghcao || 0,
      },

      createdBy: req.session.user?.id || null,
    });

    res.redirect("/admin/exams");
  } catch (err) {
    console.error("Lỗi khi lưu bài thi:", err);
    res.status(500).send("Lỗi khi lưu bài thi");
  }
};

module.exports.edit = async (req, res) => {
  try {
    const { id } = req.params;
    const exam = await Exams.findById(id)
      .populate("gradeSubjectId")
      .populate("questionBankId")
      .populate("createdBy");

    const gradeSubjects = await GradeSubject.find({ deleted: false })
      .populate("gradeId")
      .populate("subjectId");

    const questionBanks = await QuestionBank.find({ deleted: false });
    const users = await Users.find({ deleted: false });

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };

    res.render("admin/pages/exams/edit", {
      prefixadmin: "/admin",
      exam,
      gradeSubjects,
      questionBanks,
      users,
      user,
    });
  } catch (error) {
    console.error("Lỗi khi tải trang sửa bài thi:", error);
    res.status(500).send("Lỗi khi tải trang sửa bài thi");
  }
};

module.exports.editPost = async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;

    await Exams.updateOne(
      { _id: id },
      {
        examName: data.examName,
        gradeSubjectId: data.gradeSubjectId,
        questionBankId: data.questionBankId,
        duration: data.duration,
        packageLevel: data.packageLevel,
        numMultipleChoice: data.numMultipleChoice,
        numTrueFalse: data.numTrueFalse,
        numShortAnswer: data.numShortAnswer,

        multipleChoiceLevels: {
          nhanbiet: data.mcLevels_nhanbiet || 0,
          thonghieu: data.mcLevels_thonghieu || 0,
          vandung: data.mcLevels_vandung || 0,
          vandungcao: data.mcLevels_vandungcao || 0,
        },

        trueFalseLevels: {
          nhanbiet: data.tfLevels_nhanbiet || 0,
          thonghieu: data.tfLevels_thonghieu || 0,
          vandung: data.tfLevels_vandung || 0,
          vandungcao: data.tfLevels_vandungcao || 0,
        },

        shortAnswerLevels: {
          nhanbiet: data.saLevels_nhanbiet || 0,
          thonghieu: data.saLevels_thonghieu || 0,
          vandung: data.saLevels_vandung || 0,
          vandungcao: data.saLevels_vandungcao || 0,
        },

        createdBy: req.session.user?.id || null,
      }
    );

    res.redirect("/admin/exams");
  } catch (err) {
    console.error("Lỗi khi cập nhật bài thi:", err);
    res.status(500).send("Lỗi khi cập nhật bài thi");
  }
};

module.exports.delete = async (req, res) => {
  try {
    const id = req.params.id;
    await Exams.updateOne(
      { _id: id },
      { deleted: true, deletedAt: new Date() }
    );
    res.redirect("/admin/exams");
  } catch (err) {
    console.error("Lỗi khi xóa bài thi:", err);
    res.status(500).send("Lỗi khi xóa bài thi");
  }
};

module.exports.startExam = async (req, res) => {
  try {
    const id = req.params.id;

    const exam = await Exams.findById(id)
      .populate({
        path: "gradeSubjectId",
        populate: [
          { path: "gradeId", select: "gradeName" },
          { path: "subjectId", select: "subjectName" },
        ],
      })
      .populate("questionBankId", "name")
      .populate("createdBy", "fullName");

    if (!exam) {
      return res.status(404).send("Không tìm thấy bài thi!");
    }

    res.render("admin/pages/exams/start", {
      pageTitle: "Bắt đầu làm bài thi",
      exam,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Đã xảy ra lỗi khi mở bài thi!");
  }
};

module.exports.doExam = async (req, res) => {
  try {
    const id = req.params.id;

    const exam = await Exams.findById(id)
      .populate({
        path: "questionBankId",
        populate: {
          path: "questions",
          model: "Questions",
        },
      })
      .populate({
        path: "gradeSubjectId",
        populate: [
          { path: "gradeId", select: "gradeName" },
          { path: "subjectId", select: "subjectName" },
        ],
      });

    if (!exam) return res.status(404).send("Không tìm thấy bài thi");

    const allQuestions = exam.questionBankId?.questions || [];

    const multipleChoice = allQuestions.filter(
      (q) => q.questionType === "multiple_choice"
    );
    const trueFalse = allQuestions.filter(
      (q) => q.questionType === "true_false"
    );
    const shortAnswer = allQuestions.filter(
      (q) => q.questionType === "short_answer"
    );

    res.render("admin/pages/exams/do", {
      pageTitle: "Làm bài thi",
      exam,
      multipleChoice,
      trueFalse,
      shortAnswer,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Lỗi khi tải bài thi");
  }
};

module.exports.submitExam = async (req, res) => {
  try {
    const examId = req.params.id;
    const userAnswers = req.body;
    console.log("User Answers:", userAnswers);

    const exam = await Exams.findById(examId);
    if (!exam) {
      return res.status(404).send("Không tìm thấy bài thi");
    }

    const questionIds = Object.keys(userAnswers);

    const questions = await Questions.find({
      $or: [
        { _id: { $in: questionIds } },
        { "subQuestions._id": { $in: questionIds } },
      ],
    });

    console.log("\n=== Đáp án đúng trong CSDL và lựa chọn của user ===");
    let score = 0;
    let total = 0;

    for (const question of questions) {
      const qIdStr = question._id.toString();

      if (question.questionType === "multiple_choice") {
        total++;
        const userAnswer = userAnswers[qIdStr];
        console.log(`\nCâu hỏi (MC) ID: ${qIdStr}`);
        console.log(`  Text: ${question.questionText}`);
        console.log(`  Đáp án đúng (DB): ${question.correctAnswer}`);
        console.log(`  Người chọn: ${userAnswer}`);
        if (
          typeof userAnswer !== "undefined" &&
          String(userAnswer).trim() === String(question.correctAnswer).trim()
        ) {
          score++;
        }
      } else if (question.questionType === "short_answer") {
        total++;
        const userAnswer = userAnswers[qIdStr];
        console.log(`\nCâu hỏi (SA) ID: ${qIdStr}`);
        console.log(`  Text: ${question.questionText}`);
        console.log(`  Đáp án đúng (DB): ${question.correctAnswer}`);
        console.log(`  Người trả lời: ${userAnswer}`);
        if (
          typeof userAnswer !== "undefined" &&
          String(userAnswer).trim().toLowerCase() ===
            String(question.correctAnswer).trim().toLowerCase()
        ) {
          score++;
        }
      } else if (
        question.questionType === "true_false" &&
        Array.isArray(question.subQuestions)
      ) {
        console.log(`\nCâu hỏi (TF) ID: ${qIdStr}`);
        console.log(`  Text: ${question.questionText}`);

        question.subQuestions.forEach((sub, idx) => {
          const subIdStr = sub._id ? sub._id.toString() : `${qIdStr}_${idx}`;
          const userAnswer = userAnswers[subIdStr];
          console.log(`  SubQuestion #${idx + 1} ID: ${subIdStr}`);
          console.log(`    Text: ${sub.text}`);
          console.log(`    Đáp án đúng (DB): ${sub.isTrue}`);
          console.log(`    Người chọn: ${userAnswer}`);

          total++;
          if (
            typeof userAnswer !== "undefined" &&
            String(userAnswer).toLowerCase() ===
              String(sub.isTrue).toLowerCase()
          ) {
            score++;
          }
        });
      }
    }

    const finalScore = total > 0 ? ((score / total) * 10).toFixed(2) : "0.00";

    console.log(
      `\nTổng câu: ${total}, Đúng: ${score}, Điểm (thang 10): ${finalScore}`
    );

    res.render("admin/pages/exams/result", {
      pageTitle: "Kết quả bài thi",
      exam,
      questions,
      answers: userAnswers,
      score: finalScore,
      correct: score,
    });
  } catch (err) {
    console.error("Lỗi khi chấm bài:", err);
    res.status(500).send("Lỗi server khi nộp bài");
  }
};

module.exports.getQuestionBanksByGradeAndPackage = async (req, res) => {
  try {
    const { gradeSubjectId, packageLevel } = req.query;

    if (!gradeSubjectId || !packageLevel) {
      return res.json([]);
    }

    const banks = await QuestionBank.find({
      deleted: false,
      gradeSubjectId,
      packageLevel,
    });

    res.json(banks);
  } catch (error) {
    console.error("Lỗi lấy bộ câu hỏi:", error);
    res.status(500).json([]);
  }
};
