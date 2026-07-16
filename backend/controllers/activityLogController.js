const asyncHandler = require('express-async-handler');
const ActivityLog = require('../models/ActivityLog');

// @desc    Get recent activity logs for the logged-in user
// @route   GET /api/activity-logs?limit=20
// @access  Private
const getActivityLogs = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 20;

  const logs = await ActivityLog.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(limit);

  res.status(200).json({ success: true, data: logs });
});

module.exports = { getActivityLogs };
