module.exports.home = async (req, res) => {
  try {
    res.render("client/pages/home/home", {
      pageTitle: "Trang chủ",
      currentPath: req.originalUrl,
      user: req.session.user,
    });
  } catch (error) {
    console.error("Lỗi khi tải trang chủ:", error);
    res.status(500).send("Lỗi khi tải trang chủ");
  }
};
