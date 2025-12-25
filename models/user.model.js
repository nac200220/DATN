const mongoose = require("mongoose");
const slug = require("mongoose-slug-updater");
mongoose.plugin(slug);

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      maxlength: 50,
      trim: true,
    },
    fullName: { type: String, required: true, maxlength: 100 },

    email: {
      type: String,
      required: true,
      unique: true,
      maxlength: 100,
    },

    password: {
      type: String,
      required: true,
      maxlength: 255,
    },
    faceVector: { type: [Number], default: [] },

    faceImage: { type: String, default: "" },

    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
    },

    birthDate: {
      type: Date,
    },

    address: {
      type: String,
      maxlength: 255,
    },
    gradeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Grades",
      //required: true,
      required: function () {
        return this.role === "student";
      },
    },
    plan: {
      type: String,
      enum: ["free", "pro", "vip"],
      default: "free",
    },

    // Ngày hết hạn gói PRO/VIP
    planExpireAt: { type: Date, default: null },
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
const Users = mongoose.model("Users", userSchema, "users");

module.exports = Users;
