const QRCode = require("qrcode");
const Users = require("../../models/user.model");

const PLANS = {
  pro: {
    key: "pro",
    name: "PRO",
    price: 200000,
    durationDays: 30,
    description: "Mở khóa đề PRO và nâng cao",
  },
  vip: {
    key: "vip",
    name: "VIP",
    price: 1000000,
    durationDays: 365,
    description: "Mở khóa toàn bộ nội dung VIP",
  },
};

const PAYMENT_BASE_URL =
  process.env.PAYMENT_BASE_URL || "https://your-site.com/pay";

exports.listPlans = async (req, res) => {
  const user = req.session.user || {
    fullName: "Người dùng",
    faceImage: "/assets/img/avatar.jpg",
  };

  res.render("client/pages/plans/index", {
    pageTitle: "Mua gói",
    currentPath: req.originalUrl,
    plans: Object.values(PLANS),
    user,
  });
};

exports.showPlan = async (req, res) => {
  const planKey = req.params.plan;
  const plan = PLANS[planKey];
  if (!plan) return res.status(404).send("Plan not found");

  const user = req.session.user;

  const checkoutUrl = `${PAYMENT_BASE_URL}/checkout?userId=${user._id}&plan=${plan.key}&amount=${plan.price}`;

  let qrDataUrl = "";
  try {
    qrDataUrl = await QRCode.toDataURL(checkoutUrl);
  } catch (err) {
    console.error("QR gen error", err);
  }

  res.render("client/pages/plans/show", {
    plan,
    qrDataUrl,
    checkoutUrl,
    user,
  });
};

exports.checkout = async (req, res) => {
  const planKey = req.params.plan;
  const plan = PLANS[planKey];
  if (!plan) return res.status(404).send("Plan not found");

  const user = req.session.user;

  const checkoutUrl = `${PAYMENT_BASE_URL}/checkout?userId=${user._id}&plan=${plan.key}&amount=${plan.price}`;

  const qrDataUrl = await QRCode.toDataURL(checkoutUrl);

  res.render("client/pages/plans/checkout", {
    plan,
    qrDataUrl,
    checkoutUrl,
    user,
  });
};
