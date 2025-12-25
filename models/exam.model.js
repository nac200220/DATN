const mongoose = require("mongoose");
const slug = require("mongoose-slug-updater");
mongoose.plugin(slug);

const examSchema = new mongoose.Schema(
  {
    examName: { type: String, required: true },
    gradeSubjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GradeSubject",
    },
    questionBankId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "QuestionBanks",
      required: true,
    },
    duration: { type: Number, required: true },

    numMultipleChoice: { type: Number, default: 0 },
    numTrueFalse: { type: Number, default: 0 },
    numShortAnswer: { type: Number, default: 0 },

    multipleChoiceLevels: {
      nhanbiet: { type: Number, default: 0 },
      thonghieu: { type: Number, default: 0 },
      vandung: { type: Number, default: 0 },
      vandungcao: { type: Number, default: 0 },
    },
    trueFalseLevels: {
      nhanbiet: { type: Number, default: 0 },
      thonghieu: { type: Number, default: 0 },
      vandung: { type: Number, default: 0 },
      vandungcao: { type: Number, default: 0 },
    },
    shortAnswerLevels: {
      nhanbiet: { type: Number, default: 0 },
      thonghieu: { type: Number, default: 0 },
      vandung: { type: Number, default: 0 },
      vandungcao: { type: Number, default: 0 },
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      default: null,
    },
    packageLevel: {
      type: String,
      enum: ["free", "pro", "vip"],
      default: "free",
    },
    isPublished: { type: Boolean, default: false },
    deleted: { type: Boolean, default: false },
    deletedAt: Date,
  },
  { timestamps: true }
);

const Exams = mongoose.model("Exams", examSchema, "exams");
module.exports = Exams;
