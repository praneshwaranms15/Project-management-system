const Attendance = require('../models/Attendance');
const Task = require('../models/Task');
const Project = require('../models/Project');
const LeaveRequest = require('../models/LeaveRequest');
const User = require('../models/User');
const ApiResponse = require('../utils/ApiResponse');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');

exports.attendanceReport = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.employee) filter.employee = req.query.employee;
    if (req.query.from && req.query.to) {
      filter.date = { $gte: new Date(req.query.from), $lte: new Date(req.query.to) };
    }

    const records = await Attendance.find(filter)
      .populate('employee', 'name employeeId department')
      .sort({ date: -1 });

    return ApiResponse.success(res, records);
  } catch (error) {
    next(error);
  }
};

exports.performanceReport = async (req, res, next) => {
  try {
    const employees = await User.find({ role: 'employee', isActive: true }).select(
      'name employeeId department performanceScore leaveBalance'
    );

    const report = await Promise.all(
      employees.map(async (emp) => {
        const [tasksAssigned, tasksCompleted, attendance] = await Promise.all([
          Task.countDocuments({ assignedTo: emp._id }),
          Task.countDocuments({ assignedTo: emp._id, status: 'completed' }),
          Attendance.find({ employee: emp._id }),
        ]);
        const present = attendance.filter((a) => a.status === 'present' || a.status === 'half_day').length;
        const lateCount = attendance.filter((a) => a.isLate).length;
        const workingHours = attendance.reduce((s, a) => s + (a.totalWorkingHours || 0), 0);

        return {
          employee: emp,
          tasksAssigned,
          tasksCompleted,
          attendancePercent: attendance.length ? Math.round((present / attendance.length) * 100) : 0,
          lateCount,
          workingHours: Math.round(workingHours * 100) / 100,
          performanceScore: emp.performanceScore,
        };
      })
    );

    return ApiResponse.success(res, report);
  } catch (error) {
    next(error);
  }
};

exports.taskReport = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.project) filter.project = req.query.project;
    if (req.query.assignedTo) filter.assignedTo = req.query.assignedTo;

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name employeeId')
      .populate('project', 'name')
      .sort({ createdAt: -1 });

    const summary = await Task.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);

    return ApiResponse.success(res, { tasks, summary });
  } catch (error) {
    next(error);
  }
};

exports.projectReport = async (req, res, next) => {
  try {
    const projects = await Project.find()
      .populate('teamMembers', 'name')
      .populate('createdBy', 'name');

    const report = await Promise.all(
      projects.map(async (p) => {
        const taskCount = await Task.countDocuments({ project: p._id });
        const completed = await Task.countDocuments({ project: p._id, status: 'completed' });
        return { ...p.toObject(), taskCount, completedTasks: completed };
      })
    );

    return ApiResponse.success(res, report);
  } catch (error) {
    next(error);
  }
};

exports.leaveReport = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.from && req.query.to) {
      filter.fromDate = { $gte: new Date(req.query.from) };
      filter.toDate = { $lte: new Date(req.query.to) };
    }

    const leaves = await LeaveRequest.find(filter)
      .populate('employee', 'name employeeId department')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 });

    return ApiResponse.success(res, leaves);
  } catch (error) {
    next(error);
  }
};

exports.exportReport = async (req, res, next) => {
  try {
    const { type, format } = req.params;
    let data = [];
    let columns = [];
    let title = '';

    switch (type) {
      case 'attendance': {
        const records = await Attendance.find()
          .populate('employee', 'name employeeId department')
          .sort({ date: -1 })
          .limit(1000);
        title = 'Attendance Report';
        columns = ['Employee', 'Employee ID', 'Date', 'Check In', 'Check Out', 'Hours', 'Status', 'Late'];
        data = records.map((r) => [
          r.employee?.name || '',
          r.employee?.employeeId || '',
          r.date?.toISOString().split('T')[0],
          r.checkIn ? new Date(r.checkIn).toLocaleTimeString() : '',
          r.checkOut ? new Date(r.checkOut).toLocaleTimeString() : '',
          r.totalWorkingHours,
          r.status,
          r.isLate ? 'Yes' : 'No',
        ]);
        break;
      }
      case 'tasks': {
        const tasks = await Task.find()
          .populate('assignedTo', 'name')
          .populate('project', 'name')
          .limit(1000);
        title = 'Task Report';
        columns = ['Task', 'Project', 'Assigned To', 'Status', 'Priority', 'Progress', 'End Date'];
        data = tasks.map((t) => [
          t.name,
          t.project?.name || '',
          t.assignedTo?.name || '',
          t.status,
          t.priority,
          `${t.progress}%`,
          t.endDate?.toISOString().split('T')[0] || '',
        ]);
        break;
      }
      case 'leaves': {
        const leaves = await LeaveRequest.find()
          .populate('employee', 'name employeeId')
          .limit(1000);
        title = 'Leave Report';
        columns = ['Employee', 'Type', 'From', 'To', 'Days', 'Status', 'Reason'];
        data = leaves.map((l) => [
          l.employee?.name || '',
          l.leaveType,
          l.fromDate?.toISOString().split('T')[0],
          l.toDate?.toISOString().split('T')[0],
          l.days,
          l.status,
          l.reason,
        ]);
        break;
      }
      case 'performance': {
        const employees = await User.find({ role: 'employee' }).select(
          'name employeeId department performanceScore'
        );
        title = 'Performance Report';
        columns = ['Employee', 'Employee ID', 'Department', 'Performance Score'];
        data = employees.map((e) => [e.name, e.employeeId, e.department, e.performanceScore]);
        break;
      }
      case 'projects': {
        const projects = await Project.find();
        title = 'Project Report';
        columns = ['Project', 'Client', 'Status', 'Priority', 'Progress', 'Deadline'];
        data = projects.map((p) => [
          p.name,
          p.clientName,
          p.status,
          p.priority,
          `${p.progress}%`,
          p.deadline?.toISOString().split('T')[0] || '',
        ]);
        break;
      }
      default:
        return ApiResponse.error(res, 'Invalid report type', 400);
    }

    if (format === 'csv') {
      const csv = [columns.join(','), ...data.map((row) => row.map((c) => `"${c}"`).join(','))].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=${type}-report.csv`);
      return res.send(csv);
    }

    if (format === 'excel') {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet(title);
      sheet.addRow(columns);
      data.forEach((row) => sheet.addRow(row));
      sheet.getRow(1).font = { bold: true };
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename=${type}-report.xlsx`);
      await workbook.xlsx.write(res);
      return res.end();
    }

    if (format === 'pdf') {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=${type}-report.pdf`);
      doc.pipe(res);
      doc.fontSize(18).text(title, { align: 'center' });
      doc.moveDown();
      doc.fontSize(8).text(columns.join(' | '));
      doc.moveDown(0.5);
      data.slice(0, 100).forEach((row) => {
        doc.text(row.join(' | '));
      });
      doc.end();
      return;
    }

    return ApiResponse.error(res, 'Invalid format. Use csv, excel, or pdf.', 400);
  } catch (error) {
    next(error);
  }
};
