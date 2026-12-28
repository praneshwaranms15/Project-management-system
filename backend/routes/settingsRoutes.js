const express = require('express');
const settingsController = require('../controllers/settingsController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.use(protect);

router.get('/', settingsController.getSettings);
router.put('/', authorize('admin'), upload.single('logo'), settingsController.updateSettings);

router.get('/holidays', settingsController.getHolidays);
router.post('/holidays', authorize('admin'), settingsController.createHoliday);
router.delete('/holidays/:id', authorize('admin'), settingsController.deleteHoliday);

module.exports = router;
