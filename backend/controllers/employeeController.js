const User = require('../models/User');
const Task = require('../models/Task');
const Attendance = require('../models/Attendance');
const Document = require('../models/Document');
const ApiResponse = require('../utils/ApiResponse');
const AppError = require('../utils/AppError');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');

exports.getEmployees = async (req, res, next) => {
  try {
    const { page, limit, skip, sort } = getPagination(req.query);
    const filter = {};

    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { employeeId: { $regex: req.query.search, $options: 'i' } },
        { department: { $regex: req.query.search, $options: 'i' } },
      ];
    }
    if (req.query.department) filter.department = req.query.department;
    if (req.query.role) filter.role = req.query.role;
    if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';

    const [employees, total] = await Promise.all([
      User.find(filter).sort(sort).skip(skip).limit(limit).select('-sessions -loginHistory'),
      User.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, employees, buildPaginationMeta(total, page, limit));
  } catch (error) {
    next(error);
  }
};

exports.getEmployee = async (req, res, next) => {
  try {
    const employee = await User.findById(req.params.id).select('-sessions');
    if (!employee) return next(new AppError('Employee not found.', 404));
    return ApiResponse.success(res, employee);
  } catch (error) {
    next(error);
  }
};

exports.updateEmployee = async (req, res, next) => {
  try {
    const allowed = [
      'name', 'phone', 'department', 'designation', 'joiningDate',
      'dateOfBirth', 'address', 'emergencyContact', 'isActive', 'role',
    ];
    const updates = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    if (req.file) {
      updates.profileImage = `/uploads/profiles/${req.file.filename}`;
    }

    const employee = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!employee) return next(new AppError('Employee not found.', 404));
    return ApiResponse.success(res, employee, 'Employee updated successfully');
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const allowed = ['name', 'phone', 'dateOfBirth', 'address', 'emergencyContact'];
    const updates = {};
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        let value = req.body[field];
        if (typeof value === 'string' && (value.startsWith('{') || value.startsWith('['))) {
          try {
            value = JSON.parse(value);
          } catch {
            // keep as string
          }
        }
        updates[field] = value;
      }
    });

    if (req.file) {
      updates.profileImage = `/uploads/profiles/${req.file.filename}`;
    }

    const employee = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    return ApiResponse.success(res, employee, 'Profile updated successfully');
  } catch (error) {
    next(error);
  }
};

exports.deleteEmployee = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return next(new AppError('You cannot delete your own account.', 400));
    }

    const employee = await User.findById(req.params.id);
    if (!employee) return next(new AppError('Employee not found.', 404));
    employee.isActive = false;
    await employee.save();

    return ApiResponse.success(res, null, 'Employee deleted successfully');
  } catch (error) {
    next(error);
  }
};

exports.getPerformance = async (req, res, next) => {
  try {
    const employeeId = req.params.id || req.user._id;
    const employee = await User.findById(employeeId);
    if (!employee) return next(new AppError('Employee not found.', 404));

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [tasksAssigned, tasksCompleted, attendanceRecords] = await Promise.all([
      Task.countDocuments({ assignedTo: employeeId }),
      Task.find({ assignedTo: employeeId, status: 'completed' }),
      Attendance.find({ employee: employeeId, date: { $gte: startOfMonth } }),
    ]);

    let avgCompletionTime = 0;
    if (tasksCompleted.length) {
      const totalTime = tasksCompleted.reduce((sum, t) => {
        if (t.completedAt && t.createdAt) {
          return sum + (t.completedAt - t.createdAt) / (1000 * 60 * 60);
        }
        return sum;
      }, 0);
      avgCompletionTime = Math.round((totalTime / tasksCompleted.length) * 100) / 100;
    }

    const presentDays = attendanceRecords.filter((a) => a.status === 'present' || a.status === 'half_day').length;
    const totalDays = attendanceRecords.length || 1;
    const attendancePercent = Math.round((presentDays / totalDays) * 100);
    const workingHours = attendanceRecords.reduce((sum, a) => sum + (a.totalWorkingHours || 0), 0);
    const lateCount = attendanceRecords.filter((a) => a.isLate).length;

    // Performance score: weighted average
    const taskScore = tasksAssigned ? (tasksCompleted.length / tasksAssigned) * 40 : 0;
    const attendanceScore = (attendancePercent / 100) * 30;
    const punctualityScore = Math.max(0, 20 - lateCount * 2);
    const hoursScore = Math.min(10, (workingHours / (totalDays * 8)) * 10);
    const performanceScore = Math.round(taskScore + attendanceScore + punctualityScore + hoursScore);

    await User.findByIdAndUpdate(employeeId, { performanceScore });

    return ApiResponse.success(res, {
      employee: { id: employee._id, name: employee.name, department: employee.department },
      tasksAssigned,
      tasksCompleted: tasksCompleted.length,
      averageCompletionTime: avgCompletionTime,
      attendancePercent,
      workingHours: Math.round(workingHours * 100) / 100,
      lateCount,
      performanceScore,
    });
  } catch (error) {
    next(error);
  }
};

exports.getRankings = async (req, res, next) => {
  try {
    const rankings = await User.find({ role: 'employee', isActive: true })
      .select('name department profileImage performanceScore designation')
      .sort({ performanceScore: -1 })
      .limit(20);
    return ApiResponse.success(res, rankings);
  } catch (error) {
    next(error);
  }
};

exports.uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) return next(new AppError('Document file is required.', 400));

    const employeeId = req.params.id || req.user._id;
    if (req.user.role !== 'admin' && employeeId.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized.', 403));
    }

    const doc = await Document.create({
      employee: employeeId,
      type: req.body.type || 'other',
      title: req.body.title || req.file.originalname,
      filename: req.file.filename,
      path: `/uploads/documents/${req.file.filename}`,
      mimeType: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.user._id,
    });

    return ApiResponse.success(res, doc, 'Document uploaded successfully', 201);
  } catch (error) {
    next(error);
  }
};

exports.getDocuments = async (req, res, next) => {
  try {
    const employeeId = req.params.id || req.user._id;
    if (req.user.role !== 'admin' && employeeId.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized.', 403));
    }
    const docs = await Document.find({ employee: employeeId }).sort({ createdAt: -1 });
    return ApiResponse.success(res, docs);
  } catch (error) {
    next(error);
  }
};
