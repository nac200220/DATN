const AdminMenu = require("../../models/adminmenu.model");
const systemConfig = require("../../config/system");

module.exports.loadAdminMenu = async (req, res, next) => {
  try {
    const adminmenus = await AdminMenu.find({ MucDo: 1 }).sort({ IDMenuAd: 1 });
    const menuWithChildren = [];

    for (let menu of adminmenus) {
      const children = await AdminMenu.find({ IdCha: menu.IDMenuAd }).sort({
        IDMenuAd: 1,
      });
      menuWithChildren.push({ menu, children });
    }

    res.locals.menuWithChildren = menuWithChildren || [];
    res.locals.hoten = req.session.hoten || "Người dùng";

    next();
  } catch (err) {
    console.error(err);
    next(err);
  }
};

module.exports.index = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = 10;
  const skip = (page - 1) * limit;

  const filter = {
    HoatDong: 1,
  };

  const total = await AdminMenu.countDocuments(filter);
  const totalPages = Math.ceil(total / limit);

  const menus = await AdminMenu.find(filter)
    .sort({ ThuTu: 1 })
    .skip(skip)
    .limit(limit);

  res.render("admin/pages/adminmenu/index", {
    pageTitle: "Quản lý thanh thực đơn",
    menus,
    currentPage: page,
    totalPages,
    prefixadmin: "/admin",
  });
};

module.exports.create = async (req, res) => {
  const parentMenus = await AdminMenu.find({
    MucDo: 1,
    deleted: false,
  });

  res.render("admin/pages/adminmenu/create", {
    pageTitle: "Thêm menu",
    parentMenus,
    prefixadmin: "/admin",
  });
};

module.exports.createPost = async (req, res) => {
  const data = {
    IDMenuAd: Number(req.body.IDMenuAd),
    TenMenuAd: req.body.TenMenuAd,
    MucDo: Number(req.body.MucDo),
    IdCha: Number(req.body.IdCha),
    ThuTu: Number(req.body.ThuTu),
    HoatDong: Number(req.body.HoatDong ?? 1),
    ActionName: req.body.ActionName,
    ItemTarget: req.body.ItemTarget,
    Icon: req.body.Icon,
    IdName: req.body.IdName,
  };

  await AdminMenu.create(data);
  res.redirect("/admin/adminmenu");
};

module.exports.edit = async (req, res) => {
  const menu = await AdminMenu.findById(req.params.id);

  const parentMenus = await AdminMenu.find({
    MucDo: 1,
    deleted: false,
    _id: { $ne: menu._id },
  });

  res.render("admin/pages/adminmenu/edit", {
    pageTitle: "Chỉnh sửa menu",
    menu,
    parentMenus,
    prefixadmin: "/admin",
  });
};

module.exports.editPost = async (req, res) => {
  const data = {
    IDMenuAd: Number(req.body.IDMenuAd),
    TenMenuAd: req.body.TenMenuAd,
    MucDo: Number(req.body.MucDo),
    IdCha: Number(req.body.IdCha),
    ThuTu: Number(req.body.ThuTu),
    HoatDong: Number(req.body.HoatDong),
    ActionName: req.body.ActionName,
    ItemTarget: req.body.ItemTarget,
    Icon: req.body.Icon,
    IdName: req.body.IdName,
  };

  await AdminMenu.updateOne({ _id: req.params.id }, data);
  res.redirect("/admin/adminmenu");
};

module.exports.delete = async (req, res) => {
  await AdminMenu.updateOne(
    { _id: req.params.id },
    {
      deleted: true,
      deletedAt: new Date(),
      HoatDong: 0,
    }
  );

  res.redirect("back");
};
