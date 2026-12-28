const express = require('express');
const attendanceController = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/check-in', attendanceController.checkIn);
router.post('/lunch-out', attendanceController.lunchOut);
router.post('/lunch-in', attendanceController.lunchIn);
router.post('/check-out', attendanceController.checkOut);
router.get('/today', attendanceController.getTodayAttendance);
router.get('/my', attendanceController.getMyAttendance);
router.get('/summary/today', authorize('admin'), attendanceController.getTodaySummary);
router.get('/', authorize('admin'), attendanceController.getAllAttendance);
router.put('/:id', authorize('admin'), attendanceController.updateAttendance);

module.exports = router;
