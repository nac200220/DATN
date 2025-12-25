const mongoose = require("mongoose");

const ExamResultSchema = new mongoose.Schema({
  examId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Exams",
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Users",
    required: true,
  },
  submitted: { type: Boolean, default: false },
  submittedAt: Date,
  totalScore: {
    type: Number,
    default: 0,
  },

  maxScore: Number,
  details: [
    {
      questionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Questions",
        required: true,
      },
      questionText: String,
      questionType: {
        type: String,
        enum: ["multiple_choice", "true_false", "short_answer"],
      },
      score: Number,
      correctAnswer: String,
      userAnswer: String,
      isCorrect: Boolean,
      scoreObtained: Number,
      options: {
        type: [{ label: String, text: String }],
        default: [],
      },
      subDetails: {
        type: [
          {
            subQuestionId: mongoose.Schema.Types.ObjectId,
            text: String,
            correctAnswer: String,
            userAnswer: String,
            isCorrect: Boolean,
          },
        ],
        default: [],
      },
    },
  ],
});
module.exports = mongoose.model("ExamResults", ExamResultSchema, "examresults");
