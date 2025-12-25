const mongoose = require("mongoose");

const LessonSchema = new mongoose.Schema(
  {
    gradeSubjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GradeSubject",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    deleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Lessons", LessonSchema, "lessons");
