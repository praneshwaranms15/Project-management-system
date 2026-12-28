const Settings = require('../models/Settings');
const Holiday = require('../models/Holiday');

const getStartOfDay = (date = new Date()) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const parseTimeToMinutes = (timeStr) => {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

const getMinutesDiff = (start, end) => {
  if (!start || !end) return 0;
  return Math.max(0, (new Date(end) - new Date(start)) / (1000 * 60));
};

const calculateAttendanceMetrics = async (attendance) => {
  const settings = (await Settings.findOne()) || {
    workingHours: { start: '09:00', end: '18:00', fullDayHours: 8, halfDayHours: 4 },
    lateThresholdMinutes: 15,
  };

  const lunchDuration = getMinutesDiff(attendance.lunchOut, attendance.lunchIn);
  let totalWorkingMinutes = 0;

  if (attendance.checkIn && attendance.checkOut) {
    const totalMinutes = getMinutesDiff(attendance.checkIn, attendance.checkOut);
    totalWorkingMinutes = totalMinutes - lunchDuration;
  } else if (attendance.checkIn) {
    totalWorkingMinutes = getMinutesDiff(attendance.checkIn, new Date()) - lunchDuration;
  }

  const totalWorkingHours = Math.round((totalWorkingMinutes / 60) * 100) / 100;
  const lunchHours = Math.round((lunchDuration / 60) * 100) / 100;

  let isLate = false;
  if (attendance.checkIn) {
    const checkInMinutes =
      attendance.checkIn.getHours() * 60 + attendance.checkIn.getMinutes();
    const workStart = parseTimeToMinutes(settings.workingHours.start);
    isLate = checkInMinutes > workStart + (settings.lateThresholdMinutes || 15);
  }

  let isEarlyCheckout = false;
  if (attendance.checkOut) {
    const checkOutMinutes =
      attendance.checkOut.getHours() * 60 + attendance.checkOut.getMinutes();
    const workEnd = parseTimeToMinutes(settings.workingHours.end);
    isEarlyCheckout = checkOutMinutes < workEnd;
  }

  let status = attendance.status;
  if (attendance.checkIn) {
    if (totalWorkingHours >= settings.workingHours.fullDayHours) {
      status = 'present';
    } else if (totalWorkingHours >= settings.workingHours.halfDayHours) {
      status = 'half_day';
    } else if (attendance.checkOut) {
      status = 'half_day';
    } else {
      status = 'present';
    }
  }

  return {
    totalWorkingHours,
    lunchDuration: lunchHours,
    isLate,
    isEarlyCheckout,
    status,
  };
};

// Working days: Monday–Saturday. Only Sunday is a weekend.
const isWeekend = (date) => {
  const day = new Date(date).getDay();
  return day === 0;
};

const isHoliday = async (date) => {
  const start = getStartOfDay(date);
  const end = new Date(start);
  end.setHours(23, 59, 59, 999);
  const holiday = await Holiday.findOne({ date: { $gte: start, $lte: end } });
  return !!holiday;
};

module.exports = {
  getStartOfDay,
  calculateAttendanceMetrics,
  isWeekend,
  isHoliday,
  getMinutesDiff,
};
