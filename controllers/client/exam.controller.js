const Exams = require("../../models/exam.model");
const Question = require("../../models/question.model");
const QuestionBank = require("../../models/questionbank.model");
const ExamResults = require("../../models/examresult.model");

module.exports.startExam = async (req, res) => {
  try {
    const examId = req.params.id;
    const gradeId = req.session.gradeId;
    const subjectId = req.session.subjectId;

    const exam = await Exams.findById(examId)
      .populate({
        path: "gradeSubjectId",
        populate: [
          { path: "gradeId", select: "gradeName" },
          { path: "subjectId", select: "subjectName" },
        ],
      })
      .populate("questionBankId", "name")
      .populate("createdBy", "fullName");

    if (!exam) return res.status(404).send("Không tìm thấy bài thi");

    if (
      String(exam.gradeSubjectId.gradeId._id) !== String(gradeId) ||
      String(exam.gradeSubjectId.subjectId._id) !== String(subjectId)
    ) {
      return res.status(403).send("Bài thi này không thuộc lớp-môn của bạn");
    }

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/default-avatar.png",
    };

    res.render("client/pages/exams/start", {
      pageTitle: "Bắt đầu làm bài thi",
      exam,
      examId,
      gradeId,
      subjectId,
      user,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Lỗi khi mở bài thi");
  }
};

module.exports.doExam = async (req, res) => {
  try {
    const examId = req.params.id;
    const userId = req.session.user.id;

    const exam = await Exams.findById(examId).populate({
      path: "questionBankId",
      populate: { path: "questions", model: "Questions" },
    });

    if (!exam) return res.status(404).send("Không tìm thấy bài thi");

    const allQuestions = exam.questionBankId?.questions || [];

    const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

    const distributeByLesson = (questions, totalNeeded) => {
      const byLesson = {};

      questions.forEach((q) => {
        const lid = q.lessonId.toString();
        if (!byLesson[lid]) byLesson[lid] = [];
        byLesson[lid].push(q);
      });

      const lessonIds = Object.keys(byLesson);
      const lessonCount = lessonIds.length;

      if (lessonCount === 0) return [];

      const base = Math.floor(totalNeeded / lessonCount);
      let remainder = totalNeeded % lessonCount;

      let result = [];

      for (const lid of lessonIds) {
        let take = base;
        if (remainder > 0) {
          take++;
          remainder--;
        }

        const lessonQs = shuffle(byLesson[lid]);
        result.push(...lessonQs.slice(0, take));
      }

      return shuffle(result);
    };
    const pickQuestionsByLevels = (allQs, levelsConfig) => {
      const mucDoMap = {
        nhanbiet: "Nhận biết",
        thonghieu: "Thông hiểu",
        vandung: "Vận dụng",
        vandungcao: "Vận dụng cao",
      };

      let selected = [];

      for (const key in levelsConfig) {
        const needed = levelsConfig[key];
        if (needed <= 0) continue;

        const levelName = mucDoMap[key];

        const filtered = allQs.filter((q) => q.mucDo === levelName);

        const picked = distributeByLesson(filtered, needed);

        selected.push(...picked);
      }

      return selected;
    };

    const multipleChoiceAll = allQuestions.filter(
      (q) => q.questionType === "multiple_choice"
    );

    const trueFalseAll = allQuestions.filter(
      (q) => q.questionType === "true_false"
    );

    const shortAnswerAll = allQuestions.filter(
      (q) => q.questionType === "short_answer"
    );

    let multipleChoice = pickQuestionsByLevels(
      multipleChoiceAll,
      exam.multipleChoiceLevels
    );

    let trueFalse = pickQuestionsByLevels(trueFalseAll, exam.trueFalseLevels);

    let shortAnswer = pickQuestionsByLevels(
      shortAnswerAll,
      exam.shortAnswerLevels
    );

    multipleChoice = multipleChoice.map((q) => ({
      ...q.toObject(),
      options: shuffle(q.options),
    }));

    trueFalse = trueFalse.map((q) => ({
      ...q.toObject(),
      subQuestions: shuffle(q.subQuestions),
    }));

    const selectedQuestions = [...multipleChoice, ...trueFalse, ...shortAnswer];

    const examResult = new ExamResults({
      examId,
      userId,
      details: selectedQuestions.map((q) => {
        const detail = {
          questionId: q._id,
          questionText: q.questionText,
          questionType: q.questionType,
          score: q.score,
          correctAnswer: q.correctAnswer || "",
          userAnswer: "",
          isCorrect: false,
          scoreObtained: 0,
          options: [],
          subDetails: [],
        };

        if (q.questionType === "multiple_choice") {
          detail.options = q.options.map((opt) => ({
            label: opt.label,
            text: opt.text,
          }));
        }

        if (q.questionType === "true_false") {
          detail.subDetails = q.subQuestions.map((sub) => ({
            subQuestionId: sub._id,
            text: sub.text,
            correctAnswer: sub.isTrue ? "true" : "false",
            userAnswer: "",
            isCorrect: false,
          }));
        }

        return detail;
      }),
    });

    await examResult.save();

    req.session.examResultId = examResult._id;

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/default-avatar.png",
    };

    res.render("client/pages/exams/do", {
      pageTitle: "Làm bài thi",
      exam,
      examResult,
      multipleChoice,
      trueFalse,
      shortAnswer,
      examResultId: examResult._id,
      user,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Lỗi khi tải bài thi");
  }
};

module.exports.submitExam = async (req, res) => {
  try {
    const userId = req.session.user.id;
    const examResultId = req.body.examResultId || req.session.examResultId;

    if (!examResultId)
      return res.status(400).send("Không tìm thấy kết quả làm bài");

    const examResult = await ExamResults.findById(examResultId);
    if (!examResult)
      return res.status(404).send("Không tìm thấy dữ liệu làm bài của bạn");
    if (examResult.submitted) {
      return res.redirect(`/client/exams/result/${examResult._id}`);
    }

    const userAnswers = req.body || {};
    let totalScore = 0;

    examResult.details.forEach((q) => {
      if (q.questionType === "multiple_choice") {
        q.userAnswer = userAnswers[q.questionId] || "";
        q.isCorrect = q.userAnswer === q.correctAnswer;
        q.scoreObtained = q.isCorrect ? q.score : 0;
        totalScore += q.scoreObtained;
      } else if (q.questionType === "true_false") {
        let correctCount = 0;
        q.subDetails.forEach((sub) => {
          sub.userAnswer = userAnswers[sub.subQuestionId] || "";
          sub.isCorrect = sub.userAnswer === sub.correctAnswer;
          if (sub.isCorrect) correctCount++;
        });

        const totalSub = q.subDetails.length;
        if (totalSub === 0) q.scoreObtained = 0;
        else {
          let ratio = 0;
          switch (correctCount) {
            case 4:
              ratio = 1;
              break;
            case 3:
              ratio = 0.5;
              break;
            case 2:
              ratio = 0.3;
              break;
            case 1:
              ratio = 0.1;
              break;
            default:
              ratio = 0;
          }
          q.scoreObtained = +(q.score * ratio).toFixed(2);
        }
        totalScore += q.scoreObtained;
      } else if (q.questionType === "short_answer") {
        q.userAnswer = userAnswers[q.questionId] || "";
        q.isCorrect = q.userAnswer === q.correctAnswer;
        q.scoreObtained = q.isCorrect ? q.score : 0;
        totalScore += q.scoreObtained;
      }
    });

    totalScore = +totalScore.toFixed(2);
    examResult.totalScore = totalScore;
    examResult.maxScore = examResult.details.reduce(
      (sum, q) => sum + (q.score || 0),
      0
    );
    examResult.submitted = true;
    examResult.submittedAt = new Date();

    await examResult.save();

    const exam = await Exams.findById(examResult.examId);
    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/default-avatar.png",
    };

    res.render("client/pages/exams/result", {
      pageTitle: "Kết quả bài thi",
      exam,
      examResult,
      totalScore,
      user,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Lỗi khi nộp bài");
  }
};
