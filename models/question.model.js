const mongoose = require("mongoose");
const slug = require("mongoose-slug-updater");
mongoose.plugin(slug);

const QuestionSchema = new mongoose.Schema(
  {
    gradeSubjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GradeSubject",
      required: true,
    },

    questionText: {
      type: String,
      required: true,
      trim: true,
    },

    questionImage: {
      type: String,
      default: null,
    },

    questionType: {
      type: String,
      enum: ["multiple_choice", "true_false", "short_answer"],
      default: "multiple_choice",
    },

    options: {
      type: [
        {
          label: String,
          text: String,
          image: {
            type: String,
            default: null,
          },
        },
      ],
      default: [],
    },

    subQuestions: {
      type: [
        {
          text: String,
          image: {
            type: String,
            default: null,
          },
          isTrue: Boolean,
        },
      ],
      default: [],
    },

    correctAnswer: {
      type: String,
      required: function () {
        return this.questionType !== "true_false";
      },
      default: "",
    },

    mucDo: {
      type: String,
      enum: ["Nhận biết", "Thông hiểu", "Vận dụng", "Vận dụng cao"],
      required: true,
    },

    score: {
      type: Number,
      default: 1,
    },

    tags: {
      type: [String],
      default: [],
    },
    lessonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lessons",
      required: true,
    },
    packageLevel: {
      type: String,
      enum: ["free", "pro", "vip"],
      default: "free",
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

const Question = mongoose.model("Questions", QuestionSchema, "questions");

module.exports = Question;
