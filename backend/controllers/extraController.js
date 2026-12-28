const WorkLog = require('../models/WorkLog');
const Timesheet = require('../models/Timesheet');
const DailyTarget = require('../models/DailyTarget');
const Announcement = require('../models/Announcement');
const Chat = require('../models/Chat');
const Note = require('../models/Note');
const Meeting = require('../models/Meeting');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const ApiResponse = require('../utils/ApiResponse');
const AppError = require('../utils/AppError');
const { createNotification } = require('../services/notificationService');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { getStartOfDay } = require('../services/attendanceService');

// Work Logs
exports.createWorkLog = async (req, res, next) => {
  try {
    const date = getStartOfDay(req.body.date ? new Date(req.body.date) : new Date());
    const workLog = await WorkLog.findOneAndUpdate(
      { employee: req.user._id, date },
      { content: req.body.content, tasks: req.body.tasks || [] },
      { upsert: true, new: true }
    );
    return ApiResponse.success(res, workLog, 'Work log saved', 201);
  } catch (error) {
    next(error);
  }
};

exports.getWorkLogs = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' && req.query.employee
      ? { employee: req.query.employee }
      : { employee: req.user._id };
    const logs = await WorkLog.find(filter).populate('tasks', 'name').sort({ date: -1 }).limit(30);
    return ApiResponse.success(res, logs);
  } catch (error) {
    next(error);
  }
};

// Timesheets
exports.createTimesheet = async (req, res, next) => {
  try {
    const entry = await Timesheet.create({
      employee: req.user._id,
      task: req.body.task,
      project: req.body.project,
      date: req.body.date || new Date(),
      hours: req.body.hours,
      description: req.body.description,
    });
    return ApiResponse.success(res, entry, 'Timesheet entry created', 201);
  } catch (error) {
    next(error);
  }
};

exports.getTimesheets = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' && req.query.employee
      ? { employee: req.query.employee }
      : { employee: req.user._id };
    if (req.query.from && req.query.to) {
      filter.date = { $gte: new Date(req.query.from), $lte: new Date(req.query.to) };
    }
    const entries = await Timesheet.find(filter)
      .populate('task', 'name')
      .populate('project', 'name')
      .sort({ date: -1 });
    return ApiResponse.success(res, entries);
  } catch (error) {
    next(error);
  }
};

// Daily Targets
exports.createDailyTarget = async (req, res, next) => {
  try {
    const target = await DailyTarget.create({
      employee: req.body.employee,
      date: getStartOfDay(req.body.date ? new Date(req.body.date) : new Date()),
      target: req.body.target,
      assignedBy: req.user._id,
    });

    await createNotification({
      recipient: req.body.employee,
      title: 'Daily Target Assigned',
      message: req.body.target,
      type: 'general',
      link: '/dashboard',
    });

    return ApiResponse.success(res, target, 'Daily target assigned', 201);
  } catch (error) {
    next(error);
  }
};

exports.getDailyTargets = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'employee') filter.employee = req.user._id;
    else if (req.query.employee) filter.employee = req.query.employee;

    const today = getStartOfDay();
    if (req.query.today === 'true') filter.date = today;

    const targets = await DailyTarget.find(filter)
      .populate('employee', 'name')
      .populate('assignedBy', 'name')
      .sort({ date: -1 });
    return ApiResponse.success(res, targets);
  } catch (error) {
    next(error);
  }
};

exports.updateDailyTarget = async (req, res, next) => {
  try {
    const target = await DailyTarget.findByIdAndUpdate(
      req.params.id,
      { isCompleted: req.body.isCompleted },
      { new: true }
    );
    if (!target) return next(new AppError('Target not found.', 404));
    return ApiResponse.success(res, target, 'Target updated');
  } catch (error) {
    next(error);
  }
};

// Announcements
exports.createAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.create({
      ...req.body,
      createdBy: req.user._id,
    });

    const employees = await User.find({ isActive: true, role: 'employee' });
    await Promise.all(
      employees.map((emp) =>
        createNotification({
          recipient: emp._id,
          title: 'Company Announcement',
          message: announcement.title,
          type: 'announcement',
          link: '/announcements',
        })
      )
    );

    return ApiResponse.success(res, announcement, 'Announcement created', 201);
  } catch (error) {
    next(error);
  }
};

exports.getAnnouncements = async (req, res, next) => {
  try {
    const filter = { isActive: true };
    const announcements = await Announcement.find(filter)
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .limit(20);
    return ApiResponse.success(res, announcements);
  } catch (error) {
    next(error);
  }
};

// Chat
exports.getChats = async (req, res, next) => {
  try {
    const chats = await Chat.find({ participants: req.user._id })
      .populate('participants', 'name profileImage')
      .sort({ lastMessage: -1 });
    return ApiResponse.success(res, chats);
  } catch (error) {
    next(error);
  }
};

exports.getOrCreateChat = async (req, res, next) => {
  try {
    const { participantId } = req.body;
    let chat = await Chat.findOne({
      participants: { $all: [req.user._id, participantId], $size: 2 },
    }).populate('participants', 'name profileImage');

    if (!chat) {
      chat = await Chat.create({ participants: [req.user._id, participantId], messages: [] });
      chat = await Chat.findById(chat._id).populate('participants', 'name profileImage');
    }

    return ApiResponse.success(res, chat);
  } catch (error) {
    next(error);
  }
};

exports.sendMessage = async (req, res, next) => {
  try {
    const chat = await Chat.findById(req.params.id);
    if (!chat) return next(new AppError('Chat not found.', 404));
    if (!chat.participants.some((p) => p.toString() === req.user._id.toString())) {
      return next(new AppError('Not authorized.', 403));
    }

    chat.messages.push({
      sender: req.user._id,
      content: req.body.content,
    });
    chat.lastMessage = new Date();
    await chat.save();

    const recipient = chat.participants.find((p) => p.toString() !== req.user._id.toString());
    if (recipient) {
      await createNotification({
        recipient,
        title: 'New Message',
        message: req.body.content.substring(0, 100),
        type: 'chat',
        link: '/chat',
      });
    }

    return ApiResponse.success(res, chat.messages[chat.messages.length - 1], 'Message sent', 201);
  } catch (error) {
    next(error);
  }
};

// Notes
exports.createNote = async (req, res, next) => {
  try {
    const note = await Note.create({ ...req.body, user: req.user._id });
    return ApiResponse.success(res, note, 'Note created', 201);
  } catch (error) {
    next(error);
  }
};

exports.getNotes = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };
    if (req.query.isSticky !== undefined) filter.isSticky = req.query.isSticky === 'true';
    const notes = await Note.find(filter).sort({ updatedAt: -1 });
    return ApiResponse.success(res, notes);
  } catch (error) {
    next(error);
  }
};

exports.updateNote = async (req, res, next) => {
  try {
    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true }
    );
    if (!note) return next(new AppError('Note not found.', 404));
    return ApiResponse.success(res, note, 'Note updated');
  } catch (error) {
    next(error);
  }
};

exports.deleteNote = async (req, res, next) => {
  try {
    await Note.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    return ApiResponse.success(res, null, 'Note deleted');
  } catch (error) {
    next(error);
  }
};

// Meetings
exports.createMeeting = async (req, res, next) => {
  try {
    const meeting = await Meeting.create({ ...req.body, createdBy: req.user._id });

    if (req.body.participants?.length) {
      await Promise.all(
        req.body.participants.map((p) =>
          createNotification({
            recipient: p,
            title: 'Meeting Scheduled',
            message: meeting.title,
            type: 'general',
            link: '/meetings',
          })
        )
      );
    }

    return ApiResponse.success(res, meeting, 'Meeting scheduled', 201);
  } catch (error) {
    next(error);
  }
};

exports.getMeetings = async (req, res, next) => {
  try {
    const filter = {
      $or: [{ participants: req.user._id }, { createdBy: req.user._id }],
    };
    const meetings = await Meeting.find(filter)
      .populate('participants', 'name profileImage')
      .populate('createdBy', 'name')
      .sort({ startTime: 1 });
    return ApiResponse.success(res, meetings);
  } catch (error) {
    next(error);
  }
};

exports.updateMeeting = async (req, res, next) => {
  try {
    const meeting = await Meeting.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!meeting) return next(new AppError('Meeting not found.', 404));
    return ApiResponse.success(res, meeting, 'Meeting updated');
  } catch (error) {
    next(error);
  }
};

// Activity Logs
exports.getActivityLogs = async (req, res, next) => {
  try {
    const { page, limit, skip, sort } = getPagination(req.query);
    const filter = {};
    if (req.query.user) filter.user = req.query.user;
    if (req.query.action) filter.action = req.query.action;

    const [logs, total] = await Promise.all([
      ActivityLog.find(filter)
        .populate('user', 'name profileImage')
        .sort(sort)
        .skip(skip)
        .limit(limit),
      ActivityLog.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, logs, buildPaginationMeta(total, page, limit));
  } catch (error) {
    next(error);
  }
};

// Birthdays
exports.getUpcomingBirthdays = async (req, res, next) => {
  try {
    const today = new Date();
    const employees = await User.find({
      isActive: true,
      dateOfBirth: { $exists: true, $ne: null },
    }).select('name dateOfBirth profileImage department');

    const upcoming = employees
      .map((emp) => {
        const dob = new Date(emp.dateOfBirth);
        const next = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
        if (next < today) next.setFullYear(today.getFullYear() + 1);
        const daysUntil = Math.ceil((next - today) / (1000 * 60 * 60 * 24));
        return { ...emp.toObject(), daysUntil, nextBirthday: next };
      })
      .filter((e) => e.daysUntil <= 30)
      .sort((a, b) => a.daysUntil - b.daysUntil);

    return ApiResponse.success(res, upcoming);
  } catch (error) {
    next(error);
  }
};
