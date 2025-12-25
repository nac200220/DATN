const Question = require("../../models/question.model");
const GradeSubject = require("../../models/grade_subject.model");
const Lesson = require("../../models/lesson.model");
const systemConfig = require("../../config/system");

module.exports.index = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 5;
    const skip = (page - 1) * limit;

    const search = req.query.search?.trim() || "";
    const questionType = req.query.questionType || "";

    let find = { deleted: false };

    if (search) {
      find.questionText = { $regex: search, $options: "i" };
    }

    if (questionType) {
      find.questionType = questionType;
    }

    const totalQuestions = await Question.countDocuments(find);

    const questions = await Question.find(find)
      .populate({
        path: "gradeSubjectId",
        populate: [
          { path: "subjectId", select: "subjectName" },
          { path: "gradeId", select: "gradeName" },
        ],
      })
      .populate("lessonId", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(totalQuestions / limit);

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };

    const lessons = await Lesson.find({ deleted: false });

    res.render("admin/pages/questions/index", {
      title: "Danh sách câu hỏi",
      questions,
      currentPage: page,
      limit,
      totalPages,
      prefixadmin: "/admin",
      user,
      search,
      questionType,
      lessons,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Lỗi khi hiển thị danh sách câu hỏi.");
  }
};

module.exports.create = async (req, res) => {
  try {
    const gradeSubjects = await GradeSubject.find()
      .populate("gradeId")
      .populate("subjectId");

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };
    const lessons = await Lesson.find({ deleted: false });

    res.render("admin/pages/questions/create", {
      title: "Thêm câu hỏi mới",
      gradeSubjects: gradeSubjects,
      user,
      lessons,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Lỗi khi tải form thêm câu hỏi.");
  }
};

module.exports.createpost = async (req, res) => {
  try {
    const { questionType } = req.body;

    let data = {
      gradeSubjectId: req.body.gradeSubjectId,
      lessonId: req.body.lessonId,
      questionText: req.body.questionText,
      questionType,
      mucDo: req.body.mucDo,
      score: req.body.score,
      packageLevel: req.body.packageLevel || "free",
      tags: req.body.tags?.split(",").map((t) => t.trim()) || [],
    };

    if (req.files?.questionImage) {
      data.questionImage =
        "/uploads/questions/" + req.files.questionImage[0].filename;
    }

    if (questionType === "multiple_choice") {
      data.options = [
        {
          label: "A",
          text: req.body.optionA,
          image: req.files?.optionAImage
            ? "/uploads/questions/" + req.files.optionAImage[0].filename
            : null,
        },
        {
          label: "B",
          text: req.body.optionB,
          image: req.files?.optionBImage
            ? "/uploads/questions/" + req.files.optionBImage[0].filename
            : null,
        },
        {
          label: "C",
          text: req.body.optionC,
          image: req.files?.optionCImage
            ? "/uploads/questions/" + req.files.optionCImage[0].filename
            : null,
        },
        {
          label: "D",
          text: req.body.optionD,
          image: req.files?.optionDImage
            ? "/uploads/questions/" + req.files.optionDImage[0].filename
            : null,
        },
      ];

      data.correctAnswer = req.body.correctAnswer;
    }

    if (questionType === "true_false") {
      data.subQuestions = [];

      for (let i = 0; i < 4; i++) {
        const text = req.body[`subQuestionText${i}`];
        const isTrue = req.body[`subQuestionIsTrue${i}`];

        if (!text) continue;

        data.subQuestions.push({
          text,
          isTrue: isTrue === "true",
          image: req.files?.[`subQuestionImage${i}`]
            ? "/uploads/questions/" +
              req.files[`subQuestionImage${i}`][0].filename
            : null,
        });
      }
    }

    if (questionType === "short_answer") {
      data.correctAnswer = req.body.correctAnswer;
    }

    await new Question(data).save();
    res.redirect(`${systemConfig.prefixAdmin}/questions`);
  } catch (err) {
    console.error(err);
    res.status(500).send("Lỗi khi lưu câu hỏi");
  }
};

module.exports.edit = async (req, res) => {
  try {
    const { id } = req.params;
    const question = await Question.findById(id);
    const gradeSubjects = await GradeSubject.find().populate(
      "subjectId gradeId"
    );

    if (!question) {
      return res.status(404).send("Không tìm thấy câu hỏi.");
    }

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };

    const lessons = await Lesson.find({ deleted: false });
    res.render("admin/pages/questions/edit", {
      prefixadmin: systemConfig.prefixAdmin,
      question,
      gradeSubjects,
      user,
      lessons,
    });
  } catch (error) {
    console.error("Lỗi khi tải form sửa câu hỏi:", error);
    res.status(500).send("Lỗi khi tải form sửa câu hỏi.");
  }
};

module.exports.editpost = async (req, res) => {
  try {
    console.log(">>> PATCH BODY:", req.body);
    const { id } = req.params;
    const { questionType } = req.body;

    let data = {
      gradeSubjectId: req.body.gradeSubjectId,
      lessonId: req.body.lessonId,
      questionText: req.body.questionText,
      questionType,
      mucDo: req.body.mucDo,
      score: req.body.score,
      packageLevel: req.body.packageLevel || "free",
      tags:
        req.body.tags
          ?.split(",")
          .map((t) => t.trim())
          .filter(Boolean) || [],
    };

    if (questionType === "multiple_choice") {
      data.options = [
        { label: "A", text: req.body.optionA || "" },
        { label: "B", text: req.body.optionB || "" },
        { label: "C", text: req.body.optionC || "" },
        { label: "D", text: req.body.optionD || "" },
      ];
      data.correctAnswer = (req.body.correctAnswerMC || "").toString().trim();
    } else if (questionType === "true_false") {
      data.subQuestions = [];
      for (let i = 0; i < 4; i++) {
        const text = req.body[`subQuestionText${i}`];
        const isTrue = req.body[`subQuestionIsTrue${i}`];
        if (text && text.trim() !== "") {
          data.subQuestions.push({
            text: text.trim(),
            isTrue: isTrue === "true",
          });
        }
      }
      data.correctAnswer = "";
    } else if (questionType === "short_answer") {
      data.correctAnswer = (req.body.correctAnswerSA || "").toString().trim();
    }

    await Question.findByIdAndUpdate(id, data);

    res.redirect(`${systemConfig.prefixAdmin}/questions`);
  } catch (error) {
    console.error("Lỗi khi cập nhật câu hỏi:", error);
    res.status(500).send("Đã xảy ra lỗi khi cập nhật câu hỏi.");
  }
};

module.exports.delete = async (req, res) => {
  try {
    const id = req.params.id;
    await Question.updateOne(
      { _id: id },
      { deleted: true, deletedAt: new Date() }
    );
    res.redirect(req.get("referer"));
  } catch (error) {
    console.error(error);
    res.status(500).send("Có lỗi xảy ra khi xóa câu hỏi.");
  }
};

exports.detail = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id)
      .populate({
        path: "gradeSubjectId",
        populate: [{ path: "subjectId" }, { path: "gradeId" }],
      })
      .lean();

    if (!question) {
      return res.status(404).send("Không tìm thấy câu hỏi");
    }

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };

    res.render("admin/pages/questions/detail", {
      prefixadmin: "/admin",
      question,
      user,
    });
  } catch (error) {
    console.error("Lỗi khi lấy chi tiết câu hỏi:", error);
    res.status(500).send("Có lỗi xảy ra khi lấy chi tiết câu hỏi");
  }
};

module.exports.getByGrade = async (req, res) => {
  try {
    const { gradeSubjectId } = req.params;
    const packageLevel = req.query.packageLevel || "free";
    const questions = await Question.find({
      gradeSubjectId,
      deleted: false,
      packageLevel,
    }).select("_id questionText questionType");

    const tracNghiem = questions.filter(
      (q) => q.questionType === "multiple_choice"
    );
    const dungSai = questions.filter((q) => q.questionType === "true_false");
    const tuLuan = questions.filter((q) => q.questionType === "short_answer");

    res.json({ tracNghiem, dungSai, tuLuan });
  } catch (err) {
    console.error("Lỗi khi lấy câu hỏi theo lớp:", err);
    res.status(500).json({ error: "Lỗi khi lấy câu hỏi" });
  }
};
