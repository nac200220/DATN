const Users = require("../../models/user.model");
const Notifications = require("../../models/notification.model");

const VNPAY_TEST_CARD = {
  bank: "NCB",
  cardNumber: "9704198526191432198",
  cardHolder: "NGUYEN VAN A",
  issuedDate: "07/15",
  otp: "123456",
};

exports.showCardForm = (req, res) => {
  const { plan, amount } = req.query;

  res.render("client/pages/vnp/card", {
    plan,
    amount,
    user: req.session.user,
  });
};

exports.processCardForm = (req, res) => {
  const { cardNumber, cardHolder, issuedDate, plan, amount } = req.body;

  if (
    cardNumber !== VNPAY_TEST_CARD.cardNumber ||
    cardHolder.toUpperCase() !== VNPAY_TEST_CARD.cardHolder ||
    issuedDate !== VNPAY_TEST_CARD.issuedDate
  ) {
    return res.render("client/pages/vnp/card", {
      error: "Thông tin thẻ không đúng!",
      plan,
      amount,
      user: req.session.user,
    });
  }

  req.session.vnpTemp = { plan, amount };

  return res.redirect("/client/vnp/otp");
};

exports.showOtpForm = (req, res) => {
  if (!req.session.vnpTemp) return res.redirect("/client/plans");
  res.render("client/pages/vnp/otp", {
    user: req.session.user,
  });
};

exports.processOtp = (req, res) => {
  const { otp } = req.body;

  if (otp !== VNPAY_TEST_CARD.otp) {
    return res.render("client/pages/vnp/otp", {
      error: "OTP sai!",
      user: req.session.user,
    });
  }

  const { plan } = req.session.vnpTemp;

  delete req.session.vnpTemp;

  return res.redirect(`/client/vnp/result?status=success&plan=${plan}`);
};

const PLANS = {
  pro: {
    key: "pro",
    durationDays: 30,
  },
  vip: {
    key: "vip",
    durationDays: 365,
  },
};

exports.paymentResult = async (req, res) => {
  const { status, plan } = req.query;

  const user = req.session.user;

  if (!user) {
    return res.redirect("/login?error=Bạn cần đăng nhập");
  }

  if (status === "success") {
    const planInfo = PLANS[plan];

    if (planInfo) {
      const expireAt = new Date();
      expireAt.setDate(expireAt.getDate() + planInfo.durationDays);

      await Users.findByIdAndUpdate(user.id, {
        plan: planInfo.key,
        planExpireAt: expireAt,
      });

      await Notifications.create({
        userId: user.id,
        message: `Bạn đã mua gói ${planInfo.key.toUpperCase()} thành công. Thời hạn đến ${expireAt.toLocaleDateString(
          "vi-VN"
        )}.`,
        expireAt: expireAt,
        type: "other",
      });

      req.session.user.plan = planInfo.key;
      req.session.user.planExpireAt = expireAt;
    }

    return res.render("client/pages/vnp/result", {
      status: "success",
      message: "Thanh toán thành công! Gói của bạn đã được kích hoạt.",
      plan,
      user: req.session.user,
    });
  }

  return res.render("client/pages/vnp/result", {
    status: "failed",
    message: "Thanh toán thất bại!",
    user: req.session.user,
  });
};
