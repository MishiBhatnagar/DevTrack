const router = require('express').Router();
const c = require('../controllers/issueController');
const v = require('../validators/issueValidators');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/').get(v.listRules, validate, c.listIssues).post(v.createIssueRules, validate, c.createIssue);
router
  .route('/:id')
  .get(v.idParam, validate, c.getIssue)
  .put(v.updateIssueRules, validate, c.updateIssue)
  .delete(v.idParam, validate, c.deleteIssue);
router.patch('/:id/status', v.statusRules, validate, c.updateStatus);

module.exports = router;
