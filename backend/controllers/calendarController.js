const LeaveRequest = require('../models/LeaveRequest');
const Task = require('../models/Task');
const Holiday = require('../models/Holiday');
const User = require('../models/User');
const Meeting = require('../models/Meeting');
const ApiResponse = require('../utils/ApiResponse');

exports.getCalendarEvents = async (req, res, next) => {
  try {
    const { month, year } = req.query;
    const m = parseInt(month, 10) || new Date().getMonth() + 1;
    const y = parseInt(year, 10) || new Date().getFullYear();

    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 0, 23, 59, 59);

    const leaveFilter = {
      status: 'approved',
      fromDate: { $lte: end },
      toDate: { $gte: start },
    };
    if (req.user.role === 'employee') leaveFilter.employee = req.user._id;

    const taskFilter = {
      endDate: { $gte: start, $lte: end },
      status: { $ne: 'completed' },
    };
    if (req.user.role === 'employee') taskFilter.assignedTo = req.user._id;

    const [leaves, deadlines, holidays, birthdays, meetings] = await Promise.all([
      LeaveRequest.find(leaveFilter).populate('employee', 'name'),
      Task.find(taskFilter).populate('assignedTo', 'name').select('name endDate priority assignedTo'),
      Holiday.find({ date: { $gte: start, $lte: end } }),
      User.find({
        isActive: true,
        $expr: {
          $and: [
            { $eq: [{ $month: '$dateOfBirth' }, m] },
          ],
        },
      }).select('name dateOfBirth profileImage'),
      Meeting.find({
        startTime: { $gte: start, $lte: end },
        status: 'scheduled',
        $or: [{ participants: req.user._id }, { createdBy: req.user._id }],
      }).populate('participants', 'name'),
    ]);

    const events = [
      ...leaves.map((l) => ({
        id: l._id,
        title: `Leave: ${l.employee?.name} (${l.leaveType})`,
        start: l.fromDate,
        end: l.toDate,
        type: 'leave',
        color: '#ff9800',
      })),
      ...deadlines.map((t) => ({
        id: t._id,
        title: `Deadline: ${t.name}`,
        start: t.endDate,
        end: t.endDate,
        type: 'deadline',
        color: '#f44336',
      })),
      ...holidays.map((h) => ({
        id: h._id,
        title: h.name,
        start: h.date,
        end: h.date,
        type: 'holiday',
        color: '#4caf50',
      })),
      ...birthdays.map((b) => ({
        id: b._id,
        title: `Birthday: ${b.name}`,
        start: b.dateOfBirth,
        end: b.dateOfBirth,
        type: 'birthday',
        color: '#e91e63',
      })),
      ...meetings.map((m) => ({
        id: m._id,
        title: m.title,
        start: m.startTime,
        end: m.endTime,
        type: 'meeting',
        color: '#2196f3',
      })),
    ];

    return ApiResponse.success(res, events);
  } catch (error) {
    next(error);
  }
};
