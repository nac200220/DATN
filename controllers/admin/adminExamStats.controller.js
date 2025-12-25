const ExamResults = require("../../models/examresult.model");

exports.examStats = async (req, res) => {
  const { from, to } = req.query;

  let filter = {};
  if (from && to) {
    filter.submittedAt = {
      $gte: new Date(from),
      $lte: new Date(to + "T23:59:59"),
    };
  }

  const results = await ExamResults.find(filter)
    .populate("userId")
    .populate("examId");

  const totalSubmissions = results.length;

  const uniqueUsers = new Set(results.map((r) => r.userId?._id?.toString()))
    .size;

  const avgScore =
    totalSubmissions > 0
      ? (
          results.reduce((sum, r) => sum + r.totalScore, 0) / totalSubmissions
        ).toFixed(2)
      : 0;

  const failCount = results.filter((r) => r.totalScore < 5).length;
  const passCount = totalSubmissions - failCount;

  const passRate =
    totalSubmissions > 0
      ? ((passCount / totalSubmissions) * 100).toFixed(1)
      : 0;

  const examMap = {};

  results.forEach((r) => {
    if (!r.examId) return;
    const name = r.examId.examName;
    if (!examMap[name]) {
      examMap[name] = { total: 0, count: 0 };
    }
    examMap[name].total += r.totalScore;
    examMap[name].count += 1;
  });

  const chart = {
    labels: Object.keys(examMap),
    data: Object.values(examMap).map((e) => (e.total / e.count).toFixed(2)),
  };

  const examCountMap = {};
  results.forEach((r) => {
    const name = r.examId?.examName || "Không xác định";
    examCountMap[name] = (examCountMap[name] || 0) + 1;
  });

  const topExams = Object.entries(examCountMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  res.render("admin/pages/stats/exam-stats", {
    results,
    from,
    to,
    user: req.session.user,
    dashboard: {
      totalSubmissions,
      uniqueUsers,
      avgScore,
      failCount,
      passCount,
      passRate,
    },
    chart,
    topExams,
  });
};
