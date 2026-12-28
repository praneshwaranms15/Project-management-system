const User = require('../models/User');
const Task = require('../models/Task');
const Project = require('../models/Project');
const Attendance = require('../models/Attendance');
const LeaveRequest = require('../models/LeaveRequest');
const ApiResponse = require('../utils/ApiResponse');

exports.globalSearch = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) {
      return ApiResponse.success(res, { employees: [], tasks: [], projects: [], attendance: [], leaves: [] });
    }

    const regex = { $regex: q, $options: 'i' };
    const isAdmin = req.user.role === 'admin';

    const [employees, tasks, projects, leaves] = await Promise.all([
      isAdmin
        ? User.find({
            $or: [{ name: regex }, { email: regex }, { employeeId: regex }, { department: regex }],
            isActive: true,
          })
            .select('name email employeeId department profileImage')
            .limit(10)
        : [],
      Task.find({
        $or: [{ name: regex }, { description: regex }],
        ...(isAdmin ? {} : { assignedTo: req.user._id }),
      })
        .populate('assignedTo', 'name')
        .select('name status priority assignedTo')
        .limit(10),
      Project.find({
        $or: [{ name: regex }, { clientName: regex }, { description: regex }],
      })
        .select('name clientName status priority')
        .limit(10),
      LeaveRequest.find({
        ...(isAdmin ? {} : { employee: req.user._id }),
      })
        .populate({
          path: 'employee',
          match: isAdmin ? { name: regex } : {},
          select: 'name',
        })
        .limit(10),
    ]);

    return ApiResponse.success(res, {
      employees,
      tasks,
      projects,
      leaves: leaves.filter((l) => l.employee),
    });
  } catch (error) {
    next(error);
  }
};
