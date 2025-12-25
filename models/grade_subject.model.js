const mongoose = require("mongoose");

const GradeSubjectSchema = new mongoose.Schema(
  {
    gradeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Grades",
      required: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subjects",
      required: true,
    },
    deleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: Date,
  },
  {
    timestamps: true,
  }
);

const GradeSubject = mongoose.model(
  "GradeSubject",
  GradeSubjectSchema,
  "grade_subject"
);

module.exports = GradeSubject;
