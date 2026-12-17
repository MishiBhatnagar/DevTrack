const { body, param, query } = require('express-validator');
const { ISSUE_TYPES, ISSUE_PRIORITIES, ISSUE_STATUSES } = require('../models/Issue');

const idParam = [param('id').isMongoId().withMessage('Invalid issue id')];

const fieldRules = (optional) => {
  const req = (chain) => (optional ? chain.optional() : chain);
  return [
    req(body('title')).isString().withMessage('Title must be text').trim().isLength({ min: 3, max: 150 }).withMessage('Title must be 3-150 characters'),
    body('description').optional({ values: 'null' }).isString().withMessage('Description must be text').isLength({ max: 5000 }).withMessage('Description is too long'),
    body('type').optional().isIn(ISSUE_TYPES).withMessage(`Type must be one of: ${ISSUE_TYPES.join(', ')}`),
    body('priority').optional().isIn(ISSUE_PRIORITIES).withMessage(`Priority must be one of: ${ISSUE_PRIORITIES.join(', ')}`),
    body('status').optional().isIn(ISSUE_STATUSES).withMessage(`Status must be one of: ${ISSUE_STATUSES.join(', ')}`),
    body('assignee').optional({ values: 'null' }).isString().withMessage('Assignee must be text').trim().isLength({ max: 80 }).withMessage('Assignee is too long'),
    body('dueDate').optional({ values: 'falsy' }).isISO8601().withMessage('Due date must be a valid date'),
  ];
};

const createIssueRules = fieldRules(false);
const updateIssueRules = [...idParam, ...fieldRules(true)];
const statusRules = [
  ...idParam,
  body('status').isIn(ISSUE_STATUSES).withMessage(`Status must be one of: ${ISSUE_STATUSES.join(', ')}`),
];

const listRules = [
  query('status').optional().isIn(ISSUE_STATUSES).withMessage('Invalid status filter'),
  query('priority').optional().isIn(ISSUE_PRIORITIES).withMessage('Invalid priority filter'),
  query('type').optional().isIn(ISSUE_TYPES).withMessage('Invalid type filter'),
  query('sort').optional().isIn(['newest', 'oldest', 'priority', 'priority_asc', 'updated']).withMessage('Invalid sort option'),
  query('search').optional().isString().isLength({ max: 100 }).withMessage('Search term is too long'),
];

module.exports = { idParam, createIssueRules, updateIssueRules, statusRules, listRules };
