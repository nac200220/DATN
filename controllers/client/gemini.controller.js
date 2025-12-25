require("dotenv").config();
const axios = require("axios");

const Exams = require("../../models/exam.model");
const Grades = require("../../models/grade.model");
const Subjects = require("../../models/subject.model");
const GradeSubject = require("../../models/grade_subject.model");
const QuestionBank = require("../../models/questionbank.model");
const Question = require("../../models/question.model");
const Users = require("../../models/user.model");
const ExamResults = require("../../models/examresult.model");

const {
  parseQueryIntent,
  buildQueryForEntity,
  summarizeDocs,
} = require("./aiQueryUtils");

const PRIMARY_MODEL = "gemini-2.0-flash-lite-001";
const FALLBACK_MODEL = "gemini-2.0-mini";
const MAX_RETRIES = 3;
const RETRY_DELAY = 2000;
const MAX_DOCS = 10;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function callGeminiAPI(model, prompt) {
  const url = `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await axios.post(url, {
        contents: [{ parts: [{ text: prompt }] }],
      });

      const reply =
        response.data.candidates?.[0]?.content?.parts?.[0]?.text ||
        "Không có phản hồi";

      return reply;
    } catch (error) {
      const status = error.response?.status;

      if (status === 503 && attempt < MAX_RETRIES) {
        await sleep(RETRY_DELAY * attempt);
      } else {
        throw error;
      }
    }
  }

  throw new Error("Gemini API quá tải.");
}

async function fetchDataFromDB(intent) {
  let docs = [];
  const { entity, grade, subject, id, name } = intent;

  try {
    switch (entity) {
      case "exam":
        let examFilter = { deleted: false, isPublished: true };
        if (id) examFilter._id = id;
        if (name) examFilter.examName = new RegExp(name, "i");

        let exams = await Exams.find(examFilter)
          .limit(MAX_DOCS)
          .populate({
            path: "gradeSubjectId",
            populate: [
              { path: "gradeId", model: "Grades" },
              { path: "subjectId", model: "Subjects" },
            ],
          })
          .populate("questionBankId")
          .lean();

        if (grade) {
          const gradeStr = String(grade);
          exams = exams.filter((e) => {
            const gradeName = e.gradeSubjectId?.gradeId?.gradeName || "";
            const gradeNameLower = gradeName.toLowerCase();
            return (
              gradeName === `Lớp ${grade}` ||
              gradeName === `Lớp${grade}` ||
              gradeNameLower.includes(gradeStr) ||
              gradeNameLower.includes(`lớp ${gradeStr}`) ||
              gradeNameLower.includes(`lớp${gradeStr}`)
            );
          });
        }
        if (subject) {
          const subjectLower = subject.toLowerCase();
          exams = exams.filter((e) => {
            const subjectName = e.gradeSubjectId?.subjectId?.subjectName || "";
            const subjectNameLower = subjectName.toLowerCase();
            return (
              subjectNameLower.includes(subjectLower) ||
              subjectLower.includes(subjectNameLower) ||
              (subjectLower.includes("toán") &&
                subjectNameLower.includes("toán")) ||
              (subjectLower.includes("văn") &&
                subjectNameLower.includes("văn")) ||
              (subjectLower.includes("lý") &&
                subjectNameLower.includes("lý")) ||
              (subjectLower.includes("hóa") && subjectNameLower.includes("hóa"))
            );
          });
        }

        docs = exams;
        break;

      case "questionbank":
        let qbFilter = { deleted: false };
        if (id) qbFilter._id = id;
        if (name) qbFilter.name = new RegExp(name, "i");

        let qbanks = await QuestionBank.find(qbFilter)
          .limit(MAX_DOCS)
          .populate({
            path: "gradeSubjectId",
            populate: [
              { path: "gradeId", model: "Grades" },
              { path: "subjectId", model: "Subjects" },
            ],
          })
          .populate("questions")
          .lean();

        if (grade) {
          const gradeStr = String(grade);
          qbanks = qbanks.filter((q) => {
            const gradeName = q.gradeSubjectId?.gradeId?.gradeName || "";
            const gradeNameLower = gradeName.toLowerCase();
            return (
              gradeName === `Lớp ${grade}` ||
              gradeName === `Lớp${grade}` ||
              gradeNameLower.includes(gradeStr) ||
              gradeNameLower.includes(`lớp ${gradeStr}`) ||
              gradeNameLower.includes(`lớp${gradeStr}`)
            );
          });
        }
        if (subject) {
          const subjectLower = subject.toLowerCase();
          qbanks = qbanks.filter((q) => {
            const subjectName = q.gradeSubjectId?.subjectId?.subjectName || "";
            const subjectNameLower = subjectName.toLowerCase();
            return (
              subjectNameLower.includes(subjectLower) ||
              subjectLower.includes(subjectNameLower) ||
              (subjectLower.includes("toán") &&
                subjectNameLower.includes("toán")) ||
              (subjectLower.includes("văn") &&
                subjectNameLower.includes("văn")) ||
              (subjectLower.includes("lý") &&
                subjectNameLower.includes("lý")) ||
              (subjectLower.includes("hóa") && subjectNameLower.includes("hóa"))
            );
          });
        }

        docs = qbanks;
        break;

      case "question":
        let questionFilter = { deleted: false };
        if (id) questionFilter._id = id;
        if (name) {
          questionFilter.$or = [
            { questionText: new RegExp(name, "i") },
            { tags: { $in: [new RegExp(name, "i")] } },
          ];
        }

        if (grade || subject) {
          let gradeSubjectFilter = { deleted: false };
          const gradeSubjects = await GradeSubject.find(gradeSubjectFilter)
            .populate("gradeId subjectId")
            .lean();

          let matchingGradeSubjectIds = gradeSubjects
            .filter((gs) => {
              if (grade) {
                const gradeStr = String(grade);
                const gradeName = gs.gradeId?.gradeName || "";
                const gradeNameLower = gradeName.toLowerCase();
                const gradeMatch =
                  gradeName === `Lớp ${grade}` ||
                  gradeName === `Lớp${grade}` ||
                  gradeNameLower.includes(gradeStr) ||
                  gradeNameLower.includes(`lớp ${gradeStr}`) ||
                  gradeNameLower.includes(`lớp${gradeStr}`);
                if (!gradeMatch) return false;
              }
              if (subject) {
                const subjectLower = subject.toLowerCase();
                const subjectName = gs.subjectId?.subjectName || "";
                const subjectNameLower = subjectName.toLowerCase();
                const subjectMatch =
                  subjectNameLower.includes(subjectLower) ||
                  subjectLower.includes(subjectNameLower) ||
                  (subjectLower.includes("toán") &&
                    subjectNameLower.includes("toán")) ||
                  (subjectLower.includes("văn") &&
                    subjectNameLower.includes("văn")) ||
                  (subjectLower.includes("lý") &&
                    subjectNameLower.includes("lý")) ||
                  (subjectLower.includes("hóa") &&
                    subjectNameLower.includes("hóa"));
                if (!subjectMatch) return false;
              }
              return true;
            })
            .map((gs) => gs._id);

          if (matchingGradeSubjectIds.length > 0) {
            questionFilter.gradeSubjectId = { $in: matchingGradeSubjectIds };
          } else {
            return [];
          }
        }

        docs = await Question.find(questionFilter)
          .limit(MAX_DOCS)
          .populate("gradeSubjectId")
          .lean();
        break;

      case "subject":
        let subjectFilter = { deleted: false };
        if (id) subjectFilter._id = id;
        if (name || subject) {
          const searchTerm = name || subject;
          subjectFilter.subjectName = new RegExp(searchTerm, "i");
        }
        docs = await Subjects.find(subjectFilter).limit(MAX_DOCS).lean();
        break;

      case "grade":
        let gradeFilter = { deleted: false };
        if (id) gradeFilter._id = id;
        if (name || grade) {
          const searchTerm = name || grade;
          gradeFilter.gradeName = new RegExp(searchTerm, "i");
        }
        docs = await Grades.find(gradeFilter).limit(MAX_DOCS).lean();
        break;

      case "gradesubject":
        let gsFilter = { deleted: false };
        if (id) gsFilter._id = id;

        let gradeSubjects = await GradeSubject.find(gsFilter)
          .populate("gradeId subjectId")
          .limit(MAX_DOCS)
          .lean();

        if (grade) {
          const gradeStr = String(grade);
          gradeSubjects = gradeSubjects.filter((gs) => {
            const gradeName = gs.gradeId?.gradeName || "";
            const gradeNameLower = gradeName.toLowerCase();
            return (
              gradeName === `Lớp ${grade}` ||
              gradeName === `Lớp${grade}` ||
              gradeNameLower.includes(gradeStr) ||
              gradeNameLower.includes(`lớp ${gradeStr}`) ||
              gradeNameLower.includes(`lớp${gradeStr}`)
            );
          });
        }
        if (subject) {
          const subjectLower = subject.toLowerCase();
          gradeSubjects = gradeSubjects.filter((gs) => {
            const subjectName = gs.subjectId?.subjectName || "";
            const subjectNameLower = subjectName.toLowerCase();
            return (
              subjectNameLower.includes(subjectLower) ||
              subjectLower.includes(subjectNameLower) ||
              (subjectLower.includes("toán") &&
                subjectNameLower.includes("toán")) ||
              (subjectLower.includes("văn") &&
                subjectNameLower.includes("văn")) ||
              (subjectLower.includes("lý") &&
                subjectNameLower.includes("lý")) ||
              (subjectLower.includes("hóa") && subjectNameLower.includes("hóa"))
            );
          });
        }

        docs = gradeSubjects;
        break;

      case "user":
      case "users":
        let userFilter = { deleted: false };
        if (id) userFilter._id = id;
        if (name) {
          userFilter.$or = [
            { username: new RegExp(name, "i") },
            { fullName: new RegExp(name, "i") },
            { email: new RegExp(name, "i") },
          ];
        }
        docs = await Users.find(userFilter).limit(MAX_DOCS).lean();
        break;

      case "examresult":
      case "examResult":
        let resultFilter = {};
        if (id) resultFilter._id = id;

        let results = await ExamResults.find(resultFilter)
          .populate("examId")
          .populate("userId")
          .limit(MAX_DOCS)
          .lean();

        if (name) {
          results = results.filter(
            (r) =>
              r.userId?.fullName?.toLowerCase().includes(name.toLowerCase()) ||
              r.userId?.username?.toLowerCase().includes(name.toLowerCase())
          );
        }

        docs = results;
        break;

      default:
        docs = [];
    }
  } catch (dbErr) {
    console.error("DB query error:", dbErr);
    throw dbErr;
  }

  return docs;
}

function buildPromptWithContext(message, intent, docs) {
  if (!intent.entity || docs.length === 0) {
    return `Bạn là một trợ lý AI thông minh. Hãy trả lời câu hỏi sau một cách ngắn gọn, rõ ràng bằng tiếng Việt:\n\n"${message}"`;
  }

  const context = summarizeDocs(intent.entity, docs);

  return `Bạn là một trợ lý AI của hệ thống quản lý thi trắc nghiệm. Bạn có quyền truy cập vào dữ liệu hệ thống dưới đây.

DỮ LIỆU HỆ THỐNG (${intent.entity}):
${context}

CÂU HỎI CỦA NGƯỜI DÙNG: "${message}"

YÊU CẦU:
- Hãy trả lời dựa TRỰC TIẾP trên dữ liệu hệ thống ở trên
- KHÔNG được bịa đặt hoặc thêm thông tin không có trong dữ liệu
- Nếu câu hỏi về câu hỏi trong hệ thống, hãy liệt kê chi tiết nội dung câu hỏi, đáp án, và các thông tin liên quan
- Trả lời ngắn gọn, rõ ràng, dễ hiểu bằng tiếng Việt
- Nếu không tìm thấy thông tin phù hợp trong dữ liệu, hãy nói rõ ràng`;
}

module.exports.chat = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.json({ reply: "Bạn chưa nhập nội dung!" });
    }

    const intent = parseQueryIntent(message);

    console.log("Parsed intent:", JSON.stringify(intent, null, 2));

    if (!intent.entity && (intent.grade || intent.subject)) {
      const text = message.toLowerCase();

      if (
        text.includes("thi") ||
        text.includes("kiểm tra") ||
        text.includes("đề") ||
        text.includes("bài") ||
        text.includes("exam")
      ) {
        intent.entity = "exam";
      } else if (
        intent.grade &&
        (text.includes("môn nào") ||
          text.includes("có những môn") ||
          text.includes("các môn") ||
          text.includes("môn học"))
      ) {
        intent.entity = "gradesubject";
      } else if (intent.grade && !intent.subject) {
        if (text.includes("môn")) {
          intent.entity = "gradesubject";
        }
      }
    }

    const text = message.toLowerCase();
    if (!intent.entity && text.includes("có") && text.includes("bài thi")) {
      intent.entity = "exam";
    }
    let docs = [];
    if (intent.entity) {
      try {
        docs = await fetchDataFromDB(intent);

        console.log(
          `Found ${docs.length} documents for entity: ${intent.entity}`
        );

        if (docs.length === 0) {
          const entityNames = {
            exam: "bài thi",
            questionbank: "bộ câu hỏi",
            question: "câu hỏi",
            grade: "lớp",
            subject: "môn học",
            user: "người dùng",
            examresult: "kết quả thi",
            gradesubject: "lớp - môn",
          };
          const entityName = entityNames[intent.entity] || "dữ liệu";

          let detailMsg = "";
          if (intent.grade) detailMsg += ` lớp ${intent.grade}`;
          if (intent.subject) detailMsg += ` môn ${intent.subject}`;

          return res.json({
            reply: `Không tìm thấy ${entityName}${detailMsg} trong hệ thống. Vui lòng kiểm tra lại thông tin hoặc thử tìm kiếm với điều kiện khác.`,
          });
        }
      } catch (dbErr) {
        console.error("Database error:", dbErr);
        return res.json({ reply: "Lỗi khi truy vấn database." });
      }
    }

    const prompt = buildPromptWithContext(message, intent, docs);

    try {
      const reply = await callGeminiAPI(PRIMARY_MODEL, prompt);
      return res.json({ reply });
    } catch (err1) {
      console.warn("Primary model failed:", err1.message);

      try {
        const reply2 = await callGeminiAPI(FALLBACK_MODEL, prompt);
        return res.json({ reply: reply2 });
      } catch (err2) {
        console.error("Fallback model failed:", err2.message);

        if (docs.length > 0 && intent.entity) {
          const context = summarizeDocs(intent.entity, docs);
          return res.json({
            reply: `Lỗi kết nối Gemini API. Dữ liệu tìm được:\n${context}`,
          });
        }

        return res.json({ reply: "Lỗi kết nối Gemini API." });
      }
    }
  } catch (err) {
    console.error("Chat error:", err);
    return res.json({ reply: "Lỗi server." });
  }
};
