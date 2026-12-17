const Issue = require('../models/Issue');
const asyncHandler = require('../utils/asyncHandler');

const { ISSUE_STATUSES, ISSUE_PRIORITIES, ISSUE_TYPES } = Issue;

const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]));

const getStats = asyncHandler(async (req, res) => {
  const owner = req.user._id;
  const [result] = await Issue.aggregate([
    { $match: { owner } },
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
        byType: [{ $group: { _id: '$type', count: { $sum: 1 } } }],
        overdue: [
          { $match: { dueDate: { $ne: null, $lt: new Date() }, status: { $in: ['Open', 'In Progress'] } } },
          { $count: 'count' },
        ],
        criticalOpen: [
          { $match: { priority: 'Critical', status: { $in: ['Open', 'In Progress'] } } },
          { $count: 'count' },
        ],
      },
    },
  ]);

  const status = toMap(result.byStatus);
  const priority = toMap(result.byPriority);
  const type = toMap(result.byType);
  const total = Object.values(status).reduce((a, b) => a + b, 0);
  const resolvedOrClosed = (status.Resolved || 0) + (status.Closed || 0);

  const recent = await Issue.find({ owner }).sort({ updatedAt: -1 }).limit(5);

  res.json({
    success: true,
    data: {
      total,
      open: status.Open || 0,
      inProgress: status['In Progress'] || 0,
      resolved: status.Resolved || 0,
      closed: status.Closed || 0,
      critical: priority.Critical || 0,
      criticalOpen: result.criticalOpen[0]?.count || 0,
      overdue: result.overdue[0]?.count || 0,
      resolutionRate: total ? Math.round((resolvedOrClosed / total) * 100) : 0,
      byStatus: ISSUE_STATUSES.map((name) => ({ name, value: status[name] || 0 })),
      byPriority: ISSUE_PRIORITIES.map((name) => ({ name, value: priority[name] || 0 })),
      byType: ISSUE_TYPES.map((name) => ({ name, value: type[name] || 0 })),
      recent,
    },
  });
});

module.exports = { getStats };
