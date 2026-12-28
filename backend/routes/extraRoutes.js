const express = require('express');
const extraController = require('../controllers/extraController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

// Work logs
router.post('/work-logs', extraController.createWorkLog);
router.get('/work-logs', extraController.getWorkLogs);

// Timesheets
router.post('/timesheets', extraController.createTimesheet);
router.get('/timesheets', extraController.getTimesheets);

// Daily targets
router.post('/daily-targets', authorize('admin'), extraController.createDailyTarget);
router.get('/daily-targets', extraController.getDailyTargets);
router.put('/daily-targets/:id', extraController.updateDailyTarget);

// Announcements
router.post('/announcements', authorize('admin'), extraController.createAnnouncement);
router.get('/announcements', extraController.getAnnouncements);

// Chat
router.get('/chats', extraController.getChats);
router.post('/chats', extraController.getOrCreateChat);
router.post('/chats/:id/messages', extraController.sendMessage);

// Notes
router.post('/notes', extraController.createNote);
router.get('/notes', extraController.getNotes);
router.put('/notes/:id', extraController.updateNote);
router.delete('/notes/:id', extraController.deleteNote);

// Meetings
router.post('/meetings', extraController.createMeeting);
router.get('/meetings', extraController.getMeetings);
router.put('/meetings/:id', extraController.updateMeeting);

// Activity logs
router.get('/activity-logs', authorize('admin'), extraController.getActivityLogs);

// Birthdays
router.get('/birthdays', extraController.getUpcomingBirthdays);

module.exports = router;
