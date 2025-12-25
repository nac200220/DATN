const QuestionBank = require("../../models/questionbank.model");
const Question = require("../../models/question.model");
const GradeSubject = require("../../models/grade_subject.model");
const Lesson = require("../../models/lesson.model");
const mammoth = require("mammoth");
const fs = require("fs");
const path = require("path");

module.exports.index = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 5;
    const skip = (page - 1) * limit;

    const search = req.query.search || "";
    const gradeSubjectId = req.query.gradeSubjectId || "";

    let find = { deleted: false };

    if (search) {
      find.name = { $regex: search, $options: "i" };
    }

    if (gradeSubjectId) {
      find.gradeSubjectId = gradeSubjectId;
    }

    const total = await QuestionBank.countDocuments(find);
    const totalPages = Math.ceil(total / limit);

    const banks = await QuestionBank.find(find)
      .populate({
        path: "gradeSubjectId",
        populate: [
          { path: "gradeId", select: "gradeName" },
          { path: "subjectId", select: "subjectName" },
        ],
      })
      .populate("createdBy", "fullName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const gradeSubjects = await GradeSubject.find({ deleted: false })
      .populate("gradeId", "gradeName")
      .populate("subjectId", "subjectName");

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };

    res.render("admin/pages/questionbanks/index", {
      title: "Danh sách ngân hàng câu hỏi",
      prefixadmin: "/admin",
      questionBanks: banks,
      gradeSubjects,
      currentPage: page,
      totalPages,
      search,
      gradeSubjectId,
      user,
    });
  } catch (err) {
    console.error("Lỗi khi lấy danh sách ngân hàng:", err);
    res.status(500).send("Lỗi khi lấy danh sách ngân hàng câu hỏi");
  }
};

module.exports.create = async (req, res) => {
  try {
    const gradeSubjects = await GradeSubject.find({ deleted: false })
      .populate("gradeId")
      .populate("subjectId");

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };

    res.render("admin/pages/questionbanks/create", {
      title: "Thêm ngân hàng câu hỏi",
      prefixadmin: "/admin",
      gradeSubjects: gradeSubjects,
      user,
    });
  } catch (err) {
    console.error("Lỗi khi vào trang thêm ngân hàng:", err);
    res.status(500).send("Lỗi khi vào trang thêm ngân hàng");
  }
};

module.exports.createPost = async (req, res) => {
  try {
    const { name, gradeSubjectId, questionIds, packageLevel } = req.body;
    //const userId = req.user?._id || null;
    const userId = req.session.user?.id || null;
    const bank = new QuestionBank({
      name,
      gradeSubjectId,
      createdBy: userId,
      packageLevel,
      questions: Array.isArray(questionIds) ? questionIds : [questionIds],
    });

    await bank.save();
    res.redirect("/admin/questionbanks");
  } catch (err) {
    console.error("Lỗi khi tạo ngân hàng câu hỏi:", err);
    res.status(500).send("Lỗi khi tạo ngân hàng câu hỏi");
  }
};

module.exports.edit = async (req, res) => {
  try {
    const bankId = req.params.id;
    // const bank = await QuestionBank.findById(bankId)
    //   .populate("gradeSubjectId")
    //   .populate("questions");
    const bank = await QuestionBank.findById(bankId)
      .populate({
        path: "gradeSubjectId",
        populate: [{ path: "gradeId" }, { path: "subjectId" }],
      })
      .populate("questions");
    if (!bank) return res.status(404).send("Không tìm thấy ngân hàng");

    const questions = await Question.find({
      gradeSubjectId: bank.gradeSubjectId._id,
      deleted: false,
    });

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };

    res.render("admin/pages/questionbanks/edit", {
      title: "Chỉnh sửa ngân hàng câu hỏi",
      prefixadmin: "/admin",
      bank,
      questions,
      user,
    });
  } catch (err) {
    console.error("Lỗi khi vào trang chỉnh sửa:", err);
    res.status(500).send("Lỗi khi vào trang chỉnh sửa ngân hàng");
  }
};

module.exports.editPost = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, gradeSubjectId, questionIds, packageLevel } = req.body;

    await QuestionBank.findByIdAndUpdate(id, {
      name,
      gradeSubjectId,
      questions: Array.isArray(questionIds) ? questionIds : [questionIds],
      packageLevel,
      createdBy: req.session.user?.id || null,
      updatedAt: new Date(),
    });

    res.redirect("/admin/questionbanks");
  } catch (err) {
    console.error("Lỗi khi lưu chỉnh sửa ngân hàng:", err);
    res.status(500).send("Lỗi khi lưu chỉnh sửa ngân hàng");
  }
};

module.exports.delete = async (req, res) => {
  try {
    const id = req.params.id;
    await QuestionBank.findByIdAndUpdate(id, {
      deleted: true,
      deletedAt: new Date(),
    });
    res.redirect("/admin/questionbanks");
  } catch (err) {
    console.error("Lỗi khi xóa ngân hàng:", err);
    res.status(500).send("Lỗi khi xóa ngân hàng");
  }
};

exports.detail = async (req, res) => {
  try {
    const id = req.params.id;
    const questionBank = await QuestionBank.findById(id)
      .populate({
        path: "gradeSubjectId",
        populate: [{ path: "gradeId" }, { path: "subjectId" }],
      })
      .populate("createdBy")
      .populate("questions");

    if (!questionBank) {
      return res.status(404).render("admin/error", {
        message: "Không tìm thấy ngân hàng câu hỏi.",
      });
    }

    const user = req.session.user || {
      fullName: "Người dùng",
      faceImage: "/assets/img/avatar.jpg",
    };

    res.render("admin/pages/questionbanks/detail", {
      prefixadmin: process.env.PREFIX_ADMIN || "/admin",
      questionBank,
      user,
    });
  } catch (error) {
    console.error("Lỗi khi lấy chi tiết ngân hàng:", error);
    res.status(500).render("admin/error", {
      message: "Lỗi khi lấy chi tiết ngân hàng câu hỏi.",
    });
  }
};

module.exports.getByGradeSubject = async (req, res) => {
  try {
    const { gradeSubjectId } = req.params;
    console.log("Nhận yêu cầu lấy ngân hàng theo lớp:", gradeSubjectId);
    const questionBanks = await QuestionBank.find({
      gradeSubjectId,
      deleted: false,
    }).select("_id name");

    res.json({ success: true, questionBanks });
  } catch (error) {
    console.error("Lỗi khi lấy bộ câu hỏi theo lớp - môn:", error);
    res.json({ success: false });
  }
};

module.exports.uploadForm = async (req, res) => {
  let gradeSubjects = await GradeSubject.find()
    .populate("gradeId")
    .populate("subjectId");

  gradeSubjects = gradeSubjects.filter(
    (item) => item.gradeId && item.subjectId
  );

  const user = req.session.user || {
    fullName: "Người dùng",
    faceImage: "/assets/img/avatar.jpg",
  };

  res.render("admin/pages/questionbanks/upload", {
    title: "Tải file Word thêm ngân hàng câu hỏi",
    prefixadmin: "/admin",
    gradeSubjects,
    user,
  });
};

module.exports.uploadWord = async (req, res) => {
  try {
    const { bankName, gradeSubjectId, packageLevel } = req.body;
    const filePath = req.file.path;

    const { value: html } = await mammoth.convertToHtml({ path: filePath });

    let text = html
      .replace(/<p[^>]*>/g, "")
      .replace(/<\/p>/g, "\n")
      .replace(/<br\s*\/?>/g, "\n")
      .replace(/&nbsp;/g, " ")
      .replace(/<[^>]*>/g, "")
      .replace(/\n{2,}/g, "\n")
      .trim();

    const lessonBlocks = text.split(/(?=Bài\s*\d+\.)/i).filter(Boolean);
    let questions = [];

    for (let lessonBlock of lessonBlocks) {
      const lessonTitleMatch = lessonBlock.match(
        /(Bài\s*\d+\s*[:：]?.*?)(?=\nI\.|II\.|III\.|$)/i
      );
      if (!lessonTitleMatch) continue;
      const lessonTitle = lessonTitleMatch[1].trim();

      const lesson = await Lesson.findOne({
        gradeSubjectId,
        name: lessonTitle,
      });
      if (!lesson) continue;

      const questionBlocks = lessonBlock
        .split(/(?=\n?Câu\s*\d+\s*[:：])/i)
        .filter(Boolean);

      for (let block of questionBlocks) {
        const lines = block
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);

        let questionText = "";
        let correctAnswer = "";
        let mucDo = "";
        let score = 1;
        let options = [];
        let subQuestions = [];

        const isMC = lines.some((l) => /^[A-D]\./.test(l));
        const isTF = lines.some((l) => /^[a-d]\./i.test(l));
        const isShort = /Đáp\s*án/i.test(block);

        if (isMC) {
          const match = block.match(/^Câu\s*\d+[:：]\s*([\s\S]*?)(?=\nA\.)/i);
          questionText = match ? match[1].trim() : "";
        } else if (isTF) {
          const match = block.match(
            /^Câu\s*\d+[:：]\s*([\s\S]*?)(?=\n[a-d]\.)/i
          );
          questionText = match ? match[1].trim() : "";
        } else if (isShort) {
          const match = block.match(
            /^Câu\s*\d+[:：]\s*([\s\S]*?)(?=\nĐáp\s*án)/i
          );
          questionText = match ? match[1].trim() : "";
        } else {
          const match = block.match(/^Câu\s*\d+[:：]\s*(.*)/i);
          questionText = match ? match[1].trim() : "";
        }

        let lastSubIndex = null;
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];

          if (/^Câu\s*\d+/i.test(line)) continue;

          const optionMatch = line.match(/^([A-D])\.\s*(.*)/);
          if (optionMatch) {
            const label = optionMatch[1];
            let textLines = [optionMatch[2]];

            for (let j = i + 1; j < lines.length; j++) {
              if (
                /^[A-D]\./.test(lines[j]) ||
                /^Đáp\s*án/i.test(lines[j]) ||
                /^Mức\s*độ/i.test(lines[j]) ||
                /^Điểm/i.test(lines[j]) ||
                /^Câu\s*\d+/i.test(lines[j])
              )
                break;
              textLines.push(lines[j]);
              i = j;
            }

            options.push({ label, text: textLines.join("\n").trim() });
            continue;
          }

          const subMatch = line.match(/^[a-d]\.\s*(.*)/i);
          if (subMatch) {
            subQuestions.push({ text: subMatch[1], isTrue: null });
            lastSubIndex = subQuestions.length - 1;
            continue;
          }

          if (/^(Đúng|Sai)$/i.test(line)) {
            if (lastSubIndex !== null)
              subQuestions[lastSubIndex].isTrue = line === "Đúng";
            continue;
          }

          if (/^Đáp\s*án/i.test(line)) {
            let answerLines = [];
            for (let j = i; j < lines.length; j++) {
              if (
                /^Mức\s*độ/i.test(lines[j]) ||
                /^Điểm/i.test(lines[j]) ||
                /^Câu\s*\d+/i.test(lines[j])
              )
                break;
              if (j === i) {
                answerLines.push(
                  lines[j].replace(/^Đáp\s*án\s*(đúng)?[:：\-]?\s*/i, "").trim()
                );
              } else {
                answerLines.push(lines[j].trim());
              }
              i = j;
            }
            correctAnswer = answerLines.join("\n").trim();
            continue;
          }

          if (/^Mức\s*độ/i.test(line)) {
            mucDo = line.replace(/^Mức\s*độ[:：\-]?\s*/i, "").trim();
            continue;
          }

          if (/^Điểm/i.test(line)) {
            const num = parseFloat(line.replace(/^Điểm[:：\-]?\s*/i, ""));
            score = !isNaN(num) ? num : 1;
            continue;
          }
        }

        const question = {
          gradeSubjectId,
          lessonId: lesson._id,
          questionText,
          questionType: isMC
            ? "multiple_choice"
            : isTF
            ? "true_false"
            : "short_answer",
          options,
          subQuestions,
          correctAnswer,
          mucDo,
          score,
          packageLevel,
        };

        if (question.questionText && (correctAnswer || subQuestions.length)) {
          questions.push(question);
        }
      }
    }

    if (!questions.length)
      throw new Error("Không có câu hỏi hợp lệ trong file Word.");

    const createdQuestions = await Question.insertMany(questions);

    const bank = new QuestionBank({
      name: bankName,
      gradeSubjectId,
      packageLevel,
      questions: createdQuestions.map((q) => q._id),
    });

    await bank.save();
    fs.unlinkSync(filePath);
    res.redirect("/admin/questionbanks");
  } catch (err) {
    console.error("Lỗi upload Word:", err);
    res.status(500).send("Lỗi khi xử lý file Word.");
  }
};

// module.exports.uploadWord = async (req, res) => {
//   try {
//     const { bankName, gradeSubjectId, packageLevel } = req.body;
//     const filePath = req.file.path;

//     // Chuyển Word sang HTML
//     const { value: html } = await mammoth.convertToHtml({ path: filePath });

//     // Lấy tất cả ảnh base64 từ HTML
//     const imgMatches = [...html.matchAll(/<img[^>]+src="([^"]+)"[^>]*>/g)];
//     let questionImagesMap = {};
//     imgMatches.forEach((m, idx) => {
//       questionImagesMap[idx] = m[1]; // Lưu link ảnh theo thứ tự
//     });

//     // Chuyển HTML sang text (loại bỏ tag)
//     let text = html
//       .replace(/<p[^>]*>/g, "")
//       .replace(/<\/p>/g, "\n")
//       .replace(/<br\s*\/?>/g, "\n")
//       .replace(/&nbsp;/g, " ")
//       .replace(/<[^>]*>/g, "")
//       .replace(/\n{2,}/g, "\n")
//       .trim();

//     // Chia thành lesson theo "Bài X."
//     const lessonBlocks = text.split(/(?=Bài\s*\d+\.)/i).filter(Boolean);

//     let questions = [];
//     let imgIndex = 0;

//     for (let lessonBlock of lessonBlocks) {
//       // Lấy lesson title
//       const lessonTitleMatch = lessonBlock.match(
//         /(Bài\s*\d+\s*[:：]?.*?)(?=\nI\.|II\.|III\.|$)/i
//       );
//       if (!lessonTitleMatch) continue;
//       const lessonTitle = lessonTitleMatch[1].trim();

//       // Tìm lesson trong CSDL
//       const lesson = await Lesson.findOne({
//         gradeSubjectId,
//         name: lessonTitle,
//       });
//       if (!lesson) continue;

//       // Chia block thành các câu hỏi
//       const questionBlocks = lessonBlock
//         .split(/(?=\n?Câu\s*\d+\s*[:：])/i)
//         .filter(Boolean);

//       for (let block of questionBlocks) {
//         const lines = block
//           .split("\n")
//           .map((l) => l.trim())
//           .filter(Boolean);

//         let questionText = "";
//         let correctAnswer = "";
//         let mucDo = "";
//         let score = 1;
//         let options = [];
//         let subQuestions = [];

//         const isMC = lines.some((l) => /^[A-D]\./.test(l));
//         const isTF = lines.some((l) => /^[a-d]\./i.test(l));
//         const isShort = /Đáp\s*án/i.test(block);

//         // Lấy questionText
//         if (isMC) {
//           const match = block.match(/^Câu\s*\d+[:：]\s*([\s\S]*?)(?=\nA\.)/i);
//           questionText = match ? match[1].trim() : "";
//         } else if (isTF) {
//           const match = block.match(
//             /^Câu\s*\d+[:：]\s*([\s\S]*?)(?=\n[a-d]\.)/i
//           );
//           questionText = match ? match[1].trim() : "";
//         } else if (isShort) {
//           const match = block.match(
//             /^Câu\s*\d+[:：]\s*([\s\S]*?)(?=\nĐáp\s*án)/i
//           );
//           questionText = match ? match[1].trim() : "";
//         } else {
//           const match = block.match(/^Câu\s*\d+[:：]\s*(.*)/i);
//           questionText = match ? match[1].trim() : "";
//         }

//         // Tạo object question
//         const question = {
//           gradeSubjectId,
//           lessonId: lesson._id,
//           questionText,
//           questionType: isMC
//             ? "multiple_choice"
//             : isTF
//             ? "true_false"
//             : "short_answer",
//           options,
//           subQuestions,
//           correctAnswer,
//           mucDo,
//           score,
//           packageLevel,
//           questionImage: null, // khởi tạo để gán ảnh sau
//           createdBy: req.session.user?.id || null,
//         };

//         // === Lưu ảnh nếu có ===
//         if (questionImagesMap[imgIndex]) {
//           const imgData = questionImagesMap[imgIndex];
//           const base64Match = imgData.match(/base64,(.*)/);
//           if (base64Match && base64Match[1]) {
//             const imgBuffer = Buffer.from(base64Match[1], "base64");
//             const imgName = `question_${Date.now()}_${imgIndex}.png`;
//             const savePath = path.join(
//               __dirname,
//               "../../public/uploads/questions",
//               imgName
//             );
//             fs.writeFileSync(savePath, imgBuffer);

//             question.questionImage = "/uploads/questions/" + imgName;
//             console.log("Lưu ảnh câu hỏi:", question.questionImage);
//           }
//           imgIndex++;
//         }

//         // === Xử lý các dòng còn lại ===
//         let lastSubIndex = null;
//         for (let i = 0; i < lines.length; i++) {
//           const line = lines[i];
//           if (/^Câu\s*\d+/i.test(line)) continue;

//           // Options
//           const optionMatch = line.match(/^([A-D])\.\s*(.*)/);
//           if (optionMatch) {
//             const label = optionMatch[1];
//             let textLines = [optionMatch[2]];
//             for (let j = i + 1; j < lines.length; j++) {
//               if (
//                 /^[A-D]\./.test(lines[j]) ||
//                 /^Đáp\s*án/i.test(lines[j]) ||
//                 /^Mức\s*độ/i.test(lines[j]) ||
//                 /^Điểm/i.test(lines[j]) ||
//                 /^Câu\s*\d+/i.test(lines[j])
//               )
//                 break;
//               textLines.push(lines[j]);
//               i = j;
//             }
//             options.push({ label, text: textLines.join("\n").trim() });
//             continue;
//           }

//           // SubQuestions True/False
//           const subMatch = line.match(/^[a-d]\.\s*(.*)/i);
//           if (subMatch) {
//             subQuestions.push({ text: subMatch[1], isTrue: null });
//             lastSubIndex = subQuestions.length - 1;
//             continue;
//           }
//           if (/^(Đúng|Sai)$/i.test(line)) {
//             if (lastSubIndex !== null)
//               subQuestions[lastSubIndex].isTrue = line === "Đúng";
//             continue;
//           }

//           // Correct answer
//           if (/^Đáp\s*án/i.test(line)) {
//             let answerLines = [];
//             for (let j = i; j < lines.length; j++) {
//               if (
//                 /^Mức\s*độ/i.test(lines[j]) ||
//                 /^Điểm/i.test(lines[j]) ||
//                 /^Câu\s*\d+/i.test(lines[j])
//               )
//                 break;
//               if (j === i) {
//                 answerLines.push(
//                   lines[j].replace(/^Đáp\s*án\s*(đúng)?[:：\-]?\s*/i, "").trim()
//                 );
//               } else {
//                 answerLines.push(lines[j].trim());
//               }
//               i = j;
//             }
//             question.correctAnswer = answerLines.join("\n").trim();
//             continue;
//           }

//           // MucDo
//           if (/^Mức\s*độ/i.test(line)) {
//             question.mucDo = line.replace(/^Mức\s*độ[:：\-]?\s*/i, "").trim();
//             continue;
//           }

//           // Score
//           if (/^Điểm/i.test(line)) {
//             const num = parseFloat(line.replace(/^Điểm[:：\-]?\s*/i, ""));
//             question.score = !isNaN(num) ? num : 1;
//             continue;
//           }
//         }

//         if (
//           question.questionText &&
//           (question.correctAnswer || question.subQuestions.length)
//         ) {
//           console.log("Thêm câu hỏi:", question);
//           console.log("-----------------------", question.questionImage);
//           questions.push(question);
//         }
//       }
//     }

//     if (!questions.length)
//       throw new Error("Không có câu hỏi hợp lệ trong file Word.");

//     // Lưu tất cả câu hỏi
//     const createdQuestions = await Question.insertMany(questions);

//     // Tạo QuestionBank
//     const bank = new QuestionBank({
//       name: bankName,
//       gradeSubjectId,
//       packageLevel,
//       questions: createdQuestions.map((q) => q._id),
//       createdBy: req.session.user?.id || null,
//     });

//     await bank.save();
//     fs.unlinkSync(filePath);

//     res.redirect("/admin/questionbanks");
//   } catch (err) {
//     console.error("Lỗi upload Word:", err);
//     res.status(500).send("Lỗi khi xử lý file Word.");
//   }
// };

// module.exports.uploadWord = async (req, res) => {
//   try {
//     const { bankName, gradeSubjectId, packageLevel } = req.body;
//     const filePath = req.file.path;

//     // Chuyển Word sang HTML
//     const { value: html } = await mammoth.convertToHtml({ path: filePath });

//     // Chuyển HTML sang text (loại bỏ tag)
//     let text = html
//       .replace(/<p[^>]*>/g, "")
//       .replace(/<\/p>/g, "\n")
//       .replace(/<br\s*\/?>/g, "\n")
//       .replace(/&nbsp;/g, " ")
//       .trim();

//     // Chia thành lesson theo "Bài X."
//     const lessonBlocks = text.split(/(?=Bài\s*\d+\.)/i).filter(Boolean);

//     let questions = [];

//     for (let lessonBlock of lessonBlocks) {
//       // Lấy lesson title
//       const lessonTitleMatch = lessonBlock.match(
//         /(Bài\s*\d+\s*[:：]?.*?)(?=\nI\.|II\.|III\.|$)/i
//       );
//       if (!lessonTitleMatch) continue;
//       const lessonTitle = lessonTitleMatch[1].trim();

//       // Tìm lesson trong CSDL
//       const lesson = await Lesson.findOne({
//         gradeSubjectId,
//         name: lessonTitle,
//       });
//       if (!lesson) continue;

//       // Chia block thành các câu hỏi
//       const questionBlocks = lessonBlock
//         .split(/(?=\n?Câu\s*\d+\s*[:：])/i)
//         .filter(Boolean);

//       for (let block of questionBlocks) {
//         const lines = block
//           .split("\n")
//           .map((l) => l.trim())
//           .filter(Boolean);

//         let questionText = "";
//         let correctAnswer = "";
//         let mucDo = "";
//         let score = 1;
//         let options = [];
//         let subQuestions = [];

//         const isMC = lines.some((l) => /^[A-D]\./.test(l));
//         const isTF = lines.some((l) => /^[a-d]\./i.test(l));
//         const isShort = /Đáp\s*án/i.test(block);

//         // Lấy questionText
//         if (isMC) {
//           const match = block.match(/^Câu\s*\d+[:：]\s*([\s\S]*?)(?=\nA\.)/i);
//           questionText = match ? match[1].trim() : "";
//         } else if (isTF) {
//           const match = block.match(
//             /^Câu\s*\d+[:：]\s*([\s\S]*?)(?=\n[a-d]\.)/i
//           );
//           questionText = match ? match[1].trim() : "";
//         } else if (isShort) {
//           const match = block.match(
//             /^Câu\s*\d+[:：]\s*([\s\S]*?)(?=\nĐáp\s*án)/i
//           );
//           questionText = match ? match[1].trim() : "";
//         } else {
//           const match = block.match(/^Câu\s*\d+[:：]\s*(.*)/i);
//           questionText = match ? match[1].trim() : "";
//         }

//         // Tạo object question
//         const question = {
//           gradeSubjectId,
//           lessonId: lesson._id,
//           questionText,
//           questionType: isMC
//             ? "multiple_choice"
//             : isTF
//             ? "true_false"
//             : "short_answer",
//           options,
//           subQuestions,
//           correctAnswer,
//           mucDo,
//           score,
//           packageLevel,
//           questionImage: null,
//           createdBy: req.session.user?.id || null,
//         };

//         // ==== Lưu ảnh nếu có trong block ====
//         const imgMatchesInBlock = [
//           ...block.matchAll(/<img[^>]+src="([^"]+)"[^>]*>/g),
//         ];
//         if (imgMatchesInBlock.length > 0) {
//           const imgData = imgMatchesInBlock[0][1]; // lấy ảnh đầu tiên trong block
//           const base64Match = imgData.match(/base64,(.*)/);
//           if (base64Match && base64Match[1]) {
//             const imgBuffer = Buffer.from(base64Match[1], "base64");
//             const imgName = `question_${Date.now()}.png`;
//             const savePath = path.join(
//               __dirname,
//               "../../public/uploads/questions",
//               imgName
//             );
//             fs.writeFileSync(savePath, imgBuffer);
//             question.questionImage = "/uploads/questions/" + imgName;
//             console.log("Ảnh gán cho câu hỏi:", question.questionImage);
//           }
//         }

//         // ==== Xử lý các dòng còn lại ====
//         let lastSubIndex = null;
//         for (let i = 0; i < lines.length; i++) {
//           const line = lines[i];
//           if (/^Câu\s*\d+/i.test(line)) continue;

//           // Options
//           const optionMatch = line.match(/^([A-D])\.\s*(.*)/);
//           if (optionMatch) {
//             const label = optionMatch[1];
//             let textLines = [optionMatch[2]];
//             for (let j = i + 1; j < lines.length; j++) {
//               if (
//                 /^[A-D]\./.test(lines[j]) ||
//                 /^Đáp\s*án/i.test(lines[j]) ||
//                 /^Mức\s*độ/i.test(lines[j]) ||
//                 /^Điểm/i.test(lines[j]) ||
//                 /^Câu\s*\d+/i.test(lines[j])
//               )
//                 break;
//               textLines.push(lines[j]);
//               i = j;
//             }
//             options.push({ label, text: textLines.join("\n").trim() });
//             continue;
//           }

//           // SubQuestions True/False
//           const subMatch = line.match(/^[a-d]\.\s*(.*)/i);
//           if (subMatch) {
//             subQuestions.push({ text: subMatch[1], isTrue: null });
//             lastSubIndex = subQuestions.length - 1;
//             continue;
//           }
//           if (/^(Đúng|Sai)$/i.test(line)) {
//             if (lastSubIndex !== null)
//               subQuestions[lastSubIndex].isTrue = line === "Đúng";
//             continue;
//           }

//           // Correct answer
//           if (/^Đáp\s*án/i.test(line)) {
//             let answerLines = [];
//             for (let j = i; j < lines.length; j++) {
//               if (
//                 /^Mức\s*độ/i.test(lines[j]) ||
//                 /^Điểm/i.test(lines[j]) ||
//                 /^Câu\s*\d+/i.test(lines[j])
//               )
//                 break;
//               if (j === i) {
//                 answerLines.push(
//                   lines[j].replace(/^Đáp\s*án\s*(đúng)?[:：\-]?\s*/i, "").trim()
//                 );
//               } else {
//                 answerLines.push(lines[j].trim());
//               }
//               i = j;
//             }
//             question.correctAnswer = answerLines.join("\n").trim();
//             continue;
//           }

//           // MucDo
//           if (/^Mức\s*độ/i.test(line)) {
//             question.mucDo = line.replace(/^Mức\s*độ[:：\-]?\s*/i, "").trim();
//             continue;
//           }

//           // Score
//           if (/^Điểm/i.test(line)) {
//             const num = parseFloat(line.replace(/^Điểm[:：\-]?\s*/i, ""));
//             question.score = !isNaN(num) ? num : 1;
//             continue;
//           }
//         }

//         // Thêm câu hỏi nếu hợp lệ
//         if (
//           question.questionText &&
//           (question.correctAnswer || question.subQuestions.length)
//         ) {
//           questions.push(question);
//         }
//       }
//     }

//     if (!questions.length)
//       throw new Error("Không có câu hỏi hợp lệ trong file Word.");

//     // Lưu tất cả câu hỏi
//     const createdQuestions = await Question.insertMany(questions);

//     // Tạo QuestionBank
//     const bank = new QuestionBank({
//       name: bankName,
//       gradeSubjectId,
//       packageLevel,
//       questions: createdQuestions.map((q) => q._id),
//       createdBy: req.session.user?.id || null,
//     });

//     await bank.save();

//     fs.unlinkSync(filePath);
//     res.redirect("/admin/questionbanks");
//   } catch (err) {
//     console.error("Lỗi upload Word:", err);
//     res.status(500).send("Lỗi khi xử lý file Word.");
//   }
// };
