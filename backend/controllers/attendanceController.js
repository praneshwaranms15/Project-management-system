const Attendance = require('../models/Attendance');
const ApiResponse = require('../utils/ApiResponse');
const AppError = require('../utils/AppError');
const {
  getStartOfDay,
  calculateAttendanceMetrics,
  isWeekend,
  isHoliday,
} = require('../services/attendanceService');
const { logActivity } = require('../services/activityService');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');

const resolveDayStatus = async (date) => {
  // Mon–Sat are working days; only Sunday is weekend
  if (isWeekend(date)) return 'weekend';
  if (await isHoliday(date)) return 'holiday';
  return 'absent';
};

const getOrCreateToday = async (employeeId) => {
  const today = getStartOfDay();
  let attendance = await Attendance.findOne({ employee: employeeId, date: today });
  const dayStatus = await resolveDayStatus(today);

  if (!attendance) {
    attendance = await Attendance.create({
      employee: employeeId,
      date: today,
      status: dayStatus,
    });
    return attendance;
  }

  // Fix records created before Mon–Sat rule (e.g. Saturday wrongly saved as weekend)
  if (!attendance.checkIn && (attendance.status === 'weekend' || attendance.status === 'holiday' || attendance.status === 'absent')) {
    if (attendance.status !== dayStatus) {
      attendance.status = dayStatus;
      await attendance.save();
    }
  }

  return attendance;
};

const updateMetrics = async (attendance) => {
  const metrics = await calculateAttendanceMetrics(attendance);
  Object.assign(attendance, metrics);
  await attendance.save();
  return attendance;
};

exports.checkIn = async (req, res, next) => {
  try {
    const attendance = await getOrCreateToday(req.user._id);
    const today = getStartOfDay();

    // Live day check (Mon–Sat allowed; Sunday blocked)
    if (isWeekend(today)) {
      return next(new AppError('Cannot check in on Sunday (weekend). Working days are Monday–Saturday.', 400));
    }
    if (await isHoliday(today)) {
      return next(new AppError('Cannot check in on a holiday.', 400));
    }
    if (attendance.checkIn) {
      return next(new AppError('Already checked in today.', 400));
    }

    attendance.checkIn = new Date();
    attendance.status = 'present';
    await updateMetrics(attendance);

    await logActivity({
      user: req.user._id,
      action: 'attendance',
      description: 'Checked in',
      ipAddress: req.ip,
    });

    return ApiResponse.success(res, attendance, 'Checked in successfully');
  } catch (error) {
    next(error);
  }
};

exports.lunchOut = async (req, res, next) => {
  try {
    const attendance = await getOrCreateToday(req.user._id);

    if (!attendance.checkIn) return next(new AppError('Please check in first.', 400));
    if (attendance.lunchOut) return next(new AppError('Already marked lunch out.', 400));
    if (attendance.checkOut) return next(new AppError('Already checked out.', 400));

    attendance.lunchOut = new Date();
    await updateMetrics(attendance);

    await logActivity({
      user: req.user._id,
      action: 'attendance',
      description: 'Lunch out',
      ipAddress: req.ip,
    });

    return ApiResponse.success(res, attendance, 'Lunch out recorded');
  } catch (error) {
    next(error);
  }
};

exports.lunchIn = async (req, res, next) => {
  try {
    const attendance = await getOrCreateToday(req.user._id);

    if (!attendance.lunchOut) return next(new AppError('Please mark lunch out first.', 400));
    if (attendance.lunchIn) return next(new AppError('Already marked lunch in.', 400));

    attendance.lunchIn = new Date();
    await updateMetrics(attendance);

    await logActivity({
      user: req.user._id,
      action: 'attendance',
      description: 'Lunch in',
      ipAddress: req.ip,
    });

    return ApiResponse.success(res, attendance, 'Lunch in recorded');
  } catch (error) {
    next(error);
  }
};

exports.checkOut = async (req, res, next) => {
  try {
    const attendance = await getOrCreateToday(req.user._id);

    if (!attendance.checkIn) return next(new AppError('Please check in first.', 400));
    if (attendance.lunchOut && !attendance.lunchIn) {
      return next(new AppError('Please mark lunch in before check out.', 400));
    }
    if (attendance.checkOut) return next(new AppError('Already checked out.', 400));

    attendance.checkOut = new Date();
    await updateMetrics(attendance);

    await logActivity({
      user: req.user._id,
      action: 'attendance',
      description: 'Checked out',
      ipAddress: req.ip,
    });

    return ApiResponse.success(res, attendance, 'Checked out successfully');
  } catch (error) {
    next(error);
  }
};

exports.getTodayAttendance = async (req, res, next) => {
  try {
    const attendance = await getOrCreateToday(req.user._id);
    return ApiResponse.success(res, attendance);
  } catch (error) {
    next(error);
  }
};

exports.getMyAttendance = async (req, res, next) => {
  try {
    const { page, limit, skip, sort } = getPagination(req.query);
    const filter = { employee: req.user._id };

    if (req.query.from && req.query.to) {
      filter.date = { $gte: new Date(req.query.from), $lte: new Date(req.query.to) };
    }

    const [records, total] = await Promise.all([
      Attendance.find(filter).sort(sort).skip(skip).limit(limit),
      Attendance.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, records, buildPaginationMeta(total, page, limit));
  } catch (error) {
    next(error);
  }
};

exports.getAllAttendance = async (req, res, next) => {
  try {
    const { page, limit, skip, sort } = getPagination(req.query);
    const filter = {};

    if (req.query.employee) filter.employee = req.query.employee;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.date) {
      const d = getStartOfDay(new Date(req.query.date));
      const end = new Date(d);
      end.setHours(23, 59, 59, 999);
      filter.date = { $gte: d, $lte: end };
    }
    if (req.query.from && req.query.to) {
      filter.date = { $gte: new Date(req.query.from), $lte: new Date(req.query.to) };
    }

    const [records, total] = await Promise.all([
      Attendance.find(filter)
        .populate('employee', 'name employeeId department profileImage')
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Attendance.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, records, buildPaginationMeta(total, page, limit));
  } catch (error) {
    next(error);
  }
};

exports.updateAttendance = async (req, res, next) => {
  try {
    const attendance = await Attendance.findById(req.params.id);
    if (!attendance) return next(new AppError('Attendance record not found.', 404));

    const fields = ['checkIn', 'lunchOut', 'lunchIn', 'checkOut', 'status', 'notes'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) attendance[f] = req.body[f];
    });

    attendance.isManualEdit = true;
    attendance.editedBy = req.user._id;
    await updateMetrics(attendance);

    await logActivity({
      user: req.user._id,
      action: 'attendance',
      description: `Manually edited attendance for ${attendance.employee}`,
      ipAddress: req.ip,
    });

    const populated = await Attendance.findById(attendance._id).populate(
      'employee',
      'name employeeId department'
    );

    return ApiResponse.success(res, populated, 'Attendance updated successfully');
  } catch (error) {
    next(error);
  }
};

exports.getTodaySummary = async (req, res, next) => {
  try {
    const today = getStartOfDay();
    const end = new Date(today);
    end.setHours(23, 59, 59, 999);

    const records = await Attendance.find({ date: { $gte: today, $lte: end } }).populate(
      'employee',
      'name employeeId department profileImage'
    );

    const present = records.filter((r) => r.checkIn && r.status !== 'absent');
    const absent = records.filter((r) => !r.checkIn && r.status === 'absent');
    const late = records.filter((r) => r.isLate);
    const checkedOut = records.filter((r) => r.checkOut);

    return ApiResponse.success(res, {
      present: present.length,
      absent: absent.length,
      late: late.length,
      checkedIn: present,
      checkedOut,
      lateEmployees: late,
    });
  } catch (error) {
    next(error);
  }
};
