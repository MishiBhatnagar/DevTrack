const Issue = require('../models/Issue');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const EDITABLE_FIELDS = ['title', 'description', 'type', 'priority', 'status', 'assignee', 'dueDate'];

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  priority: { priorityRank: 1, createdAt: -1 }, // most urgent first
  priority_asc: { priorityRank: -1, createdAt: -1 },
  updated: { updatedAt: -1 },
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function pick(body) {
  const out = {};
  for (const f of EDITABLE_FIELDS) {
    if (body[f] !== undefined) out[f] = body[f];
  }
  if (out.dueDate === '' ) out.dueDate = null;
  return out;
}

// Every query is scoped by owner, so a user can never read or modify another user's issue.
async function findOwnedIssue(id, userId) {
  const issue = await Issue.findOne({ _id: id, owner: userId });
  if (!issue) throw ApiError.notFound('Issue not found');
  return issue;
}

const listIssues = asyncHandler(async (req, res) => {
  const { status, priority, type, search, sort = 'newest' } = req.query;
  const filter = { owner: req.user._id };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (type) filter.type = type;
  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: rx }, { key: rx }, { description: rx }, { assignee: rx }];
  }
  const issues = await Issue.find(filter).sort(SORTS[sort] || SORTS.newest).limit(500);
  res.json({ success: true, count: issues.length, data: issues });
});

const getIssue = asyncHandler(async (req, res) => {
  const issue = await findOwnedIssue(req.params.id, req.user._id);
  res.json({ success: true, data: issue });
});

const createIssue = asyncHandler(async (req, res) => {
  // Atomic per-user counter for the readable key.
  const counter = await User.findByIdAndUpdate(
    req.user._id,
    { $inc: { issueCounter: 1 } },
    { returnDocument: 'after', projection: { issueCounter: 1 } }
  );
  const number = counter.issueCounter;
  const issue = await Issue.create({ ...pick(req.body), key: `DEV-${number}`, number, owner: req.user._id });
  res.status(201).json({ success: true, data: issue });
});

const updateIssue = asyncHandler(async (req, res) => {
  const issue = await findOwnedIssue(req.params.id, req.user._id);
  Object.assign(issue, pick(req.body));
  await issue.save();
  res.json({ success: true, data: issue });
});

const updateStatus = asyncHandler(async (req, res) => {
  const issue = await findOwnedIssue(req.params.id, req.user._id);
  issue.status = req.body.status;
  await issue.save();
  res.json({ success: true, data: issue });
});

const deleteIssue = asyncHandler(async (req, res) => {
  const issue = await findOwnedIssue(req.params.id, req.user._id);
  await issue.deleteOne();
  res.json({ success: true, message: `Issue ${issue.key} deleted`, data: { id: issue._id } });
});

module.exports = { listIssues, getIssue, createIssue, updateIssue, updateStatus, deleteIssue };
