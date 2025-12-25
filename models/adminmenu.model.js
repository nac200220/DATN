const mongoose = require("mongoose");
const slug = require("mongoose-slug-updater");
mongoose.plugin(slug);

const adminmenuSchema = new mongoose.Schema(
  {
    IDMenuAd: {
      type: Number,
      required: true,
      unique: true,
    },
    TenMenuAd: {
      type: String,
      required: true,
    },
    MucDo: {
      type: Number,
      required: true,
    },
    IdCha: {
      type: Number,
      required: true,
    },
    ThuTu: {
      type: Number,
      required: true,
    },
    HoatDong: {
      type: Number,
      default: 1,
    },
    ActionName: {
      type: String,
      default: "",
    },
    ItemTarget: {
      type: String,
      default: "",
    },
    Icon: {
      type: String,
      default: "",
    },
    IdName: {
      type: String,
      default: "",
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
const AdminMenu = mongoose.model("AdminMenu", adminmenuSchema, "adminmenu");

module.exports = AdminMenu;
