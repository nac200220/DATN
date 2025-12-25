module.exports.index = async (req, res) => {
  const user = req.session.user || {
    fullName: "Người dùng",
    faceImage: "/default-avatar.png",
  };

  res.render("client/pages/contact/index", {
    title: "Liên hệ",
    user,
    currentPath: req.originalUrl,
  });
};
