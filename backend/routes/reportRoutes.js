const express = require('express');
const reportController = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/attendance', reportController.attendanceReport);
router.get('/performance', reportController.performanceReport);
router.get('/tasks', reportController.taskReport);
router.get('/projects', reportController.projectReport);
router.get('/leaves', reportController.leaveReport);
router.get('/export/:type/:format', reportController.exportReport);

module.exports = router;
