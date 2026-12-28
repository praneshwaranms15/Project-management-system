const express = require('express');
const { body } = require('express-validator');
const leaveController = require('../controllers/leaveController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  [
    body('leaveType').isIn(['casual', 'sick', 'permission', 'wfh']),
    body('reason').notEmpty(),
    body('fromDate').isISO8601(),
    body('toDate').isISO8601(),
  ],
  validate,
  leaveController.applyLeave
);

router.get('/stats', leaveController.getLeaveStats);
router.get('/my', leaveController.getMyLeaves);
router.get('/', authorize('admin'), leaveController.getAllLeaves);
router.put('/:id/review', authorize('admin'), leaveController.reviewLeave);

module.exports = router;
