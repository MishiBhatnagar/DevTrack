const mongoose = require('mongoose');

const ISSUE_TYPES = ['Bug', 'Feature', 'Task'];
const ISSUE_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
const ISSUE_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];
// Numeric rank for sorting by priority (lower = more urgent)
const PRIORITY_RANK = { Critical: 1, High: 2, Medium: 3, Low: 4 };

const issueSchema = new mongoose.Schema(
  {
    key: { type: String, required: true }, // readable ID, e.g. DEV-12
    number: { type: Number, required: true },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: 3,
      maxlength: 150,
    },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    type: { type: String, enum: ISSUE_TYPES, default: 'Task' },
    priority: { type: String, enum: ISSUE_PRIORITIES, default: 'Medium' },
    priorityRank: { type: Number, default: PRIORITY_RANK.Medium },
    status: { type: String, enum: ISSUE_STATUSES, default: 'Open' },
    assignee: { type: String, trim: true, maxlength: 80, default: '' },
    dueDate: { type: Date, default: null },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

issueSchema.index({ owner: 1, key: 1 }, { unique: true });
issueSchema.index({ owner: 1, status: 1 });
issueSchema.index({ owner: 1, priorityRank: 1 });
issueSchema.index({ owner: 1, createdAt: -1 });

issueSchema.pre('validate', function syncPriorityRank() {
  if (this.priority) this.priorityRank = PRIORITY_RANK[this.priority] || 3;
});

issueSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    delete ret.priorityRank;
    return ret;
  },
});

module.exports = mongoose.model('Issue', issueSchema);
module.exports.ISSUE_TYPES = ISSUE_TYPES;
module.exports.ISSUE_PRIORITIES = ISSUE_PRIORITIES;
module.exports.ISSUE_STATUSES = ISSUE_STATUSES;
module.exports.PRIORITY_RANK = PRIORITY_RANK;
