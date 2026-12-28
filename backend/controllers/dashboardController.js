const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Task = require('../models/Task');
const Project = require('../models/Project');
const LeaveRequest = require('../models/LeaveRequest');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const ApiResponse = require('../utils/ApiResponse');
const { getStartOfDay } = require('../services/attendanceService');

exports.getAdminDashboard = async (req, res, next) => {
  try {
    const today = getStartOfDay();
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      totalEmployees,
      todayAttendance,
      tasksPending,
      tasksCompleted,
      projectsActive,
      leaveRequests,
      recentActivities,
      latestLogins,
      upcomingDeadlines,
    ] = await Promise.all([
      User.countDocuments({ role: 'employee', isActive: true }),
      Attendance.find({ date: { $gte: today, $lte: endOfDay } }).populate(
        'employee',
        'name employeeId department profileImage'
      ),
      Task.countDocuments({ status: { $in: ['pending', 'in_progress', 'testing', 'blocked'] } }),
      Task.countDocuments({ status: 'completed' }),
      Project.countDocuments({ status: 'active' }),
      LeaveRequest.countDocuments({ status: 'pending' }),
      ActivityLog.find().populate('user', 'name profileImage').sort({ createdAt: -1 }).limit(10),
      User.find({ lastLogin: { $exists: true } })
        .select('name lastLogin profileImage department')
        .sort({ lastLogin: -1 })
        .limit(10),
      Task.find({ endDate: { $gte: today }, status: { $ne: 'completed' } })
        .populate('assignedTo', 'name')
        .sort({ endDate: 1 })
        .limit(10),
    ]);

    const present = todayAttendance.filter((a) => a.checkIn).length;
    const late = todayAttendance.filter((a) => a.isLate).length;
    const absent = totalEmployees - present;
    const checkIns = todayAttendance.filter((a) => a.checkIn);
    const checkOuts = todayAttendance.filter((a) => a.checkOut);
    const pendingTasks = await Task.find({ status: { $in: ['pending', 'in_progress'] } })
      .populate('assignedTo', 'name')
      .sort({ priority: -1 })
      .limit(10);

    // Attendance trend (last 7 days)
    const attendanceTrend = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const end = new Date(d);
      end.setHours(23, 59, 59, 999);
      const count = await Attendance.countDocuments({
        date: { $gte: d, $lte: end },
        checkIn: { $exists: true, $ne: null },
      });
      attendanceTrend.push({
        date: d.toISOString().split('T')[0],
        present: count,
      });
    }

    // Task completion by status
    const taskCompletion = await Task.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    // Employee performance top 5
    const employeePerformance = await User.find({ role: 'employee', isActive: true })
      .select('name performanceScore department profileImage')
      .sort({ performanceScore: -1 })
      .limit(5);

    // Project progress
    const projectProgress = await Project.find({ status: { $in: ['active', 'planning'] } })
      .select('name progress status deadline')
      .limit(10);

    return ApiResponse.success(res, {
      cards: {
        todayAttendance: present,
        employeesPresent: present,
        employeesAbsent: Math.max(0, absent),
        lateEmployees: late,
        tasksPending,
        tasksCompleted,
        projectsActive,
        leaveRequests,
      },
      graphs: {
        attendanceTrend,
        taskCompletion,
        employeePerformance,
        projectProgress,
      },
      recentActivities,
      latestLogins,
      todayCheckIns: checkIns,
      todayCheckOuts: checkOuts,
      pendingTasks,
      upcomingDeadlines,
    });
  } catch (error) {
    next(error);
  }
};

exports.getEmployeeDashboard = async (req, res, next) => {
  try {
    const today = getStartOfDay();
    const endOfDay = new Date(today);
    endOfDay.setHours(23, 59, 59, 999);
    const userId = req.user._id;

    const [
      todayAttendance,
      todayTasks,
      pendingTasks,
      completedTasks,
      user,
      upcomingDeadlines,
      notifications,
    ] = await Promise.all([
      Attendance.findOne({ employee: userId, date: { $gte: today, $lte: endOfDay } }),
      Task.countDocuments({
        assignedTo: userId,
        $or: [
          { startDate: { $lte: endOfDay }, endDate: { $gte: today } },
          { status: { $in: ['pending', 'in_progress'] } },
        ],
      }),
      Task.countDocuments({ assignedTo: userId, status: { $in: ['pending', 'in_progress', 'blocked'] } }),
      Task.countDocuments({ assignedTo: userId, status: 'completed' }),
      User.findById(userId).select('leaveBalance name'),
      Task.find({ assignedTo: userId, endDate: { $gte: today }, status: { $ne: 'completed' } })
        .sort({ endDate: 1 })
        .limit(5),
      Notification.find({ recipient: userId }).sort({ createdAt: -1 }).limit(10),
    ]);

    const leavesRemaining =
      (user.leaveBalance?.casual || 0) +
      (user.leaveBalance?.sick || 0) +
      (user.leaveBalance?.permission || 0);

    return ApiResponse.success(res, {
      cards: {
        todayAttendance: todayAttendance || null,
        todayTasks,
        pendingTasks,
        completedTasks,
        workingHoursToday: todayAttendance?.totalWorkingHours || 0,
        leavesRemaining,
      },
      upcomingDeadlines,
      recentNotifications: notifications,
      leaveBalance: user.leaveBalance,
    });
  } catch (error) {
    next(error);
  }
};
