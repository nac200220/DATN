const mongoose = require("mongoose");
const slug = require("mongoose-slug-updater");
mongoose.plugin(slug);

const QuestionBankSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      slug: "name",
      unique: true,
    },

    gradeSubjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GradeSubject",
      required: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      //required: true,
      default: null,
    },

    lessons: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Lessons",
      },
    ],

    questions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Questions",
      },
    ],

    description: {
      type: String,
      default: "",
    },

    packageLevel: {
      type: String,
      enum: ["free", "pro", "vip"],
      default: "free",
    },

    isPublic: {
      type: Boolean,
      default: false,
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

const QuestionBank = mongoose.model(
  "QuestionBanks",
  QuestionBankSchema,
  "questionbanks"
);

module.exports = QuestionBank;
