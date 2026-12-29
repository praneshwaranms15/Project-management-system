const express = require('express');
const settingsController = require('../controllers/settingsController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// Company Settings
router.get('/', protect, settingsController.getSettings);

router.put(
  '/',
  protect,
  authorize('admin'),
  upload.single('logo'),
  settingsController.updateSettings
);

// Holidays
router.get('/holidays', protect, settingsController.getHolidays);

router.post(
  '/holidays',
  protect,
  authorize('admin'),
  settingsController.createHoliday
);

router.delete(
  '/holidays/:id',
  protect,
  authorize('admin'),
  settingsController.deleteHoliday
);

// Spark of the Day
// Public endpoint for today's Spark
router.get(
  '/sparks/today',
  protect,
  settingsController.getTodaySpark
);
// Admin-only endpoints
router.get('/sparks', protect, authorize('admin'), settingsController.getSparks);

router.post(
  '/sparks',
  protect,
  authorize('admin'),
  upload.single('image'),
  settingsController.createSpark
);

router.put(
  '/sparks/:id',
  protect,
  authorize('admin'),
  upload.single('image'),
  settingsController.updateSpark
);

router.delete(
  '/sparks/:id',
  protect,
  authorize('admin'),
  settingsController.deleteSpark
);

module.exports = router;