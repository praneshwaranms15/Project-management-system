const express = require('express');
const calendarController = require('../controllers/calendarController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, calendarController.getCalendarEvents);

module.exports = router;
