const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    type: {
      type: String,
      enum: ["expire_remind", "expired", "other", "cancelled"],
      required: true,
      default: "other",
    },
    expireAt: {
      type: Date,
      required: true,
      // required: function () {
      //   return this.type === "expired" || this.type === "expire_remind";
      // },
    },
  },
  { timestamps: true }
);

NotificationSchema.index({ userId: 1, type: 1, expireAt: 1 }, { unique: true });

module.exports = mongoose.model(
  "Notifications",
  NotificationSchema,
  "notifications"
);
