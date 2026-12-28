const LeaveRequest = require('../models/LeaveRequest');
const User = require('../models/User');
const ApiResponse = require('../utils/ApiResponse');
const AppError = require('../utils/AppError');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');

const calcDays = (from, to) => {
  const diff = Math.ceil((new Date(to) - new Date(from)) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, diff);
};

exports.applyLeave = async (req, res, next) => {
  try {
    const { leaveType, reason, fromDate, toDate } = req.body;
    const days = calcDays(fromDate, toDate);

    const user = await User.findById(req.user._id);
    const balance = user.leaveBalance?.[leaveType];
    if (balance !== undefined && balance < days && leaveType !== 'wfh') {
      return next(new AppError(`Insufficient ${leaveType} leave balance. Available: ${balance}`, 400));
    }

    const leave = await LeaveRequest.create({
      employee: req.user._id,
      leaveType,
      reason,
      fromDate,
      toDate,
      days,
    });

    await logActivity({
      user: req.user._id,
      action: 'leave',
      description: `Applied for ${leaveType} leave (${days} days)`,
      ipAddress: req.ip,
    });

    const admins = await User.find({ role: 'admin', isActive: true });
    await Promise.all(
      admins.map((admin) =>
        createNotification({
          recipient: admin._id,
          title: 'New Leave Request',
          message: `${user.name} applied for ${leaveType} leave`,
          type: 'general',
          link: '/leaves',
        })
      )
    );

    return ApiResponse.success(res, leave, 'Leave applied successfully', 201);
  } catch (error) {
    next(error);
  }
};

exports.getMyLeaves = async (req, res, next) => {
  try {
    const { page, limit, skip, sort } = getPagination(req.query);
    const filter = { employee: req.user._id };
    if (req.query.status) filter.status = req.query.status;

    const [leaves, total] = await Promise.all([
      LeaveRequest.find(filter).sort(sort).skip(skip).limit(limit),
      LeaveRequest.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, leaves, buildPaginationMeta(total, page, limit));
  } catch (error) {
    next(error);
  }
};

exports.getAllLeaves = async (req, res, next) => {
  try {
    const { page, limit, skip, sort } = getPagination(req.query);
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.employee) filter.employee = req.query.employee;
    if (req.query.leaveType) filter.leaveType = req.query.leaveType;

    const [leaves, total] = await Promise.all([
      LeaveRequest.find(filter)
        .populate('employee', 'name employeeId department profileImage')
        .populate('reviewedBy', 'name')
        .sort(sort)
        .skip(skip)
        .limit(limit),
      LeaveRequest.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, leaves, buildPaginationMeta(total, page, limit));
  } catch (error) {
    next(error);
  }
};

exports.reviewLeave = async (req, res, next) => {
  try {
    const { status, reviewNotes } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return next(new AppError('Status must be approved or rejected.', 400));
    }

    const leave = await LeaveRequest.findById(req.params.id).populate('employee', 'name leaveBalance');
    if (!leave) return next(new AppError('Leave request not found.', 404));
    if (leave.status !== 'pending') return next(new AppError('Leave already reviewed.', 400));

    leave.status = status;
    leave.reviewedBy = req.user._id;
    leave.reviewNotes = reviewNotes;
    leave.reviewedAt = new Date();
    await leave.save();

    if (status === 'approved' && leave.leaveType !== 'wfh') {
      const user = await User.findById(leave.employee._id || leave.employee);
      if (user.leaveBalance[leave.leaveType] !== undefined) {
        user.leaveBalance[leave.leaveType] = Math.max(0, user.leaveBalance[leave.leaveType] - leave.days);
        await user.save();
      }
    }

    await createNotification({
      recipient: leave.employee._id || leave.employee,
      title: `Leave ${status}`,
      message: `Your ${leave.leaveType} leave request has been ${status}`,
      type: status === 'approved' ? 'leave_approved' : 'leave_rejected',
      link: '/leaves',
    });

    await logActivity({
      user: req.user._id,
      action: 'leave',
      description: `${status} leave for ${leave.employee.name}`,
      ipAddress: req.ip,
    });

    return ApiResponse.success(res, leave, `Leave ${status} successfully`);
  } catch (error) {
    next(error);
  }
};

exports.getLeaveStats = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { employee: req.user._id };
    const [pending, approved, rejected] = await Promise.all([
      LeaveRequest.countDocuments({ ...filter, status: 'pending' }),
      LeaveRequest.countDocuments({ ...filter, status: 'approved' }),
      LeaveRequest.countDocuments({ ...filter, status: 'rejected' }),
    ]);

    const user = await User.findById(req.user._id).select('leaveBalance');

    return ApiResponse.success(res, {
      pending,
      approved,
      rejected,
      leaveBalance: user.leaveBalance,
    });
  } catch (error) {
    next(error);
  }
};
