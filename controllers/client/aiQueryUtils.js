const SUBJECT_KEYWORDS = [
  "toán",
  "ly",
  "lý",
  "hóa",
  "hoa",
  "sinh",
  "van",
  "văn",
  "anh",
  "gdcd",
  "sử",
  "địa",
  "dia",
];
const ENTITY_KEYWORDS = {
  exam: [
    "bài thi",
    "đề thi",
    "bài kiểm tra",
    "kiểm tra",
    "exam",
    "có bài thi",
    "có đề thi",
  ],
  questionbank: ["ngân hàng câu hỏi", "bộ câu hỏi", "questionbank"],
  question: ["câu hỏi", "câu"],
  subject: ["môn", "môn học", "subject", "những môn", "các môn"],
  grade: ["lớp", "khối", "grade"],
  user: ["học sinh", "giáo viên", "user", "tên", "tài khoản"],
  examresult: ["kết quả", "điểm", "score", "examresult"],
  gradesubject: [
    "lớp - môn",
    "gradeSubject",
    "grade-subject",
    "môn nào",
    "có những môn",
    "các môn",
  ],
};

function parseQueryIntent(message) {
  const text = message.toLowerCase();

  let entity = null;
  const sortedEntities = Object.entries(ENTITY_KEYWORDS).sort(
    (a, b) =>
      Math.max(...b[1].map((k) => k.length)) -
      Math.max(...a[1].map((k) => k.length))
  );

  for (const [key, arr] of sortedEntities) {
    const sortedKeywords = arr.sort((a, b) => b.length - a.length);
    for (const k of sortedKeywords) {
      if (text.includes(k)) {
        entity = key;
        break;
      }
    }
    if (entity) break;
  }
  let grade = null;
  const gradeMatch = text.match(/(?:lớp|khối)\s*(\d{1,2})|^(\d{1,2})(?:\s|$)/);
  if (gradeMatch) {
    grade = Number(gradeMatch[1] || gradeMatch[2]);
  }

  let subject = null;
  const sortedSubjects = [...SUBJECT_KEYWORDS].sort(
    (a, b) => b.length - a.length
  );
  for (const s of sortedSubjects) {
    if (text.includes(s)) {
      subject = s
        .replace("hoa", "hóa")
        .replace("ly", "lý")
        .replace("van", "văn")
        .replace("dia", "địa");
      break;
    }
  }

  const idMatch = text.match(/id[:\s]*([0-9a-f]{24})/i);
  const nameMatch = text.match(/tên[:\s]*([a-z0-9\u00C0-\u017F\s\-]+)/i);

  return {
    entity,
    grade,
    subject,
    id: idMatch ? idMatch[1] : null,
    name: nameMatch ? nameMatch[1].trim() : null,
    raw: message,
  };
}

function buildQueryForEntity(intent) {
  const { entity, grade, subject, id, name } = intent;
  const filter = {};

  if (id) {
    filter._id = id;
    return { filter };
  }

  if (name) {
    filter.$or = [
      { examName: new RegExp(name, "i") },
      { name: new RegExp(name, "i") },
      { subjectName: new RegExp(name, "i") },
      { fullName: new RegExp(name, "i") },
    ];
  }

  if (
    grade &&
    (entity === "exam" || entity === "gradesubject" || entity === "grade")
  ) {
    filter.grade = grade;
  }

  if (subject) {
    filter.$or = filter.$or || [];
    filter.$or.push(
      { subjectName: new RegExp(subject, "i") },
      { subject: new RegExp(subject, "i") }
    );
    filter.subject = subject;
  }

  return { filter };
}

function summarizeDocs(entity, docs) {
  const lines = [];
  const take = (obj, keys) => {
    const out = {};
    for (const k of keys) {
      if (obj[k] !== undefined) out[k] = obj[k];
    }
    return out;
  };

  for (const d of docs.slice(0, 10)) {
    if (entity === "exam") {
      const gradeName = d.gradeSubjectId?.gradeId?.gradeName || "N/A";
      const subjectName = d.gradeSubjectId?.subjectId?.subjectName || "N/A";
      const qbankName = d.questionBankId?.name || "N/A";
      lines.push(
        JSON.stringify({
          _id: d._id,
          examName: d.examName,
          duration: d.duration,
          grade: gradeName,
          subject: subjectName,
          questionBank: qbankName,
          numMultipleChoice: d.numMultipleChoice || 0,
          numTrueFalse: d.numTrueFalse || 0,
          numShortAnswer: d.numShortAnswer || 0,
          isPublished: d.isPublished,
        })
      );
    } else if (entity === "question") {
      const gradeName = d.gradeSubjectId?.gradeId?.gradeName || "N/A";
      const subjectName = d.gradeSubjectId?.subjectId?.subjectName || "N/A";
      const summary = {
        _id: d._id,
        questionText: d.questionText,
        questionType: d.questionType,
        mucDo: d.mucDo,
        score: d.score,
        grade: gradeName,
        subject: subjectName,
      };

      if (d.questionType === "multiple_choice" && d.options) {
        summary.options = d.options;
        summary.correctAnswer = d.correctAnswer;
      }

      if (d.questionType === "true_false" && d.subQuestions) {
        summary.subQuestions = d.subQuestions;
      }

      if (d.questionType === "short_answer") {
        summary.correctAnswer = d.correctAnswer;
      }

      if (d.tags && d.tags.length > 0) {
        summary.tags = d.tags;
      }

      lines.push(JSON.stringify(summary));
    } else if (entity === "questionbank" || entity === "questionBank") {
      const gradeName = d.gradeSubjectId?.gradeId?.gradeName || "N/A";
      const subjectName = d.gradeSubjectId?.subjectId?.subjectName || "N/A";
      lines.push(
        JSON.stringify({
          _id: d._id,
          name: d.name,
          grade: gradeName,
          subject: subjectName,
          countQuestions: Array.isArray(d.questions) ? d.questions.length : 0,
          isPublic: d.isPublic,
          description: d.description || "",
        })
      );
    } else if (entity === "subject") {
      lines.push(
        JSON.stringify({
          _id: d._id,
          subjectName: d.subjectName,
          description: d.description || "",
        })
      );
    } else if (entity === "grade") {
      lines.push(
        JSON.stringify({
          _id: d._id,
          gradeName: d.gradeName,
          description: d.description || "",
        })
      );
    } else if (entity === "user" || entity === "users") {
      lines.push(
        JSON.stringify({
          _id: d._id,
          username: d.username,
          fullName: d.fullName,
          email: d.email,
          role: d.role,
        })
      );
    } else if (entity === "gradesubject" || entity === "gradeSubject") {
      const gradeName = d.gradeId?.gradeName || "N/A";
      const subjectName = d.subjectId?.subjectName || "N/A";
      lines.push(
        JSON.stringify({
          _id: d._id,
          grade: gradeName,
          subject: subjectName,
        })
      );
    } else if (entity === "examresult" || entity === "examResult") {
      const examName = d.examId?.examName || "N/A";
      const userName = d.userId?.fullName || d.userId?.username || "N/A";
      lines.push(
        JSON.stringify({
          _id: d._id,
          examName: examName,
          userName: userName,
          submitted: d.submitted,
          submittedAt: d.submittedAt,
          totalScore: d.totalScore,
          maxScore: d.maxScore,
          detailsCount: d.details ? d.details.length : 0,
        })
      );
    } else {
      lines.push(JSON.stringify(d));
    }
  }

  return lines.join("\n");
}

module.exports = {
  parseQueryIntent,
  buildQueryForEntity,
  summarizeDocs,
};
