/**
 * Production cleanup — remove demo/duplicate data before go-live.
 * Keeps one admin account and company settings.
 *
 * Usage: node cleanup.js
 */
require('dotenv').config();
const connectDB = require('./config/db');
const User = require('./models/User');
const Attendance = require('./models/Attendance');
const Task = require('./models/Task');
const SubTask = require('./models/SubTask');
const Comment = require('./models/Comment');
const Project = require('./models/Project');
const LeaveRequest = require('./models/LeaveRequest');
const Notification = require('./models/Notification');
const ActivityLog = require('./models/ActivityLog');
const WorkLog = require('./models/WorkLog');
const Timesheet = require('./models/Timesheet');
const DailyTarget = require('./models/DailyTarget');
const Announcement = require('./models/Announcement');
const Note = require('./models/Note');
const Document = require('./models/Document');
const Holiday = require('./models/Holiday');
const Settings = require('./models/Settings');
const { hashPassword } = require('./utils/password');

const DEMO_USERNAMES = [
  'admin',
  'johndoe',
  'janesmith',
  'mikejohnson',
  'sarahwilliams',
];

const DEMO_EMAILS = [
  'admin@company.com',
  'john.doe@company.com',
  'jane.smith@company.com',
  'mike.johnson@company.com',
  'sarah.williams@company.com',
];

const LIVE_ADMIN = {
  employeeId: 'EMP001',
  name: 'Anushya',
  email: 'anushya@gmail.com',
  phone: '9047754194',
  username: 'anushya@gmail.com',
  password: '9047754194',
};

const removeDuplicatesByKey = async (Model, keyFields, label) => {
  const docs = await Model.find().sort({ createdAt: 1 }).lean();
  const seen = new Map();
  const toDelete = [];

  for (const doc of docs) {
    const key = keyFields.map((f) => String(doc[f] ?? '')).join('|');
    if (!key || key === keyFields.map(() => '').join('|')) continue;
    if (seen.has(key)) {
      toDelete.push(doc._id);
    } else {
      seen.set(key, doc._id);
    }
  }

  if (toDelete.length) {
    await Model.deleteMany({ _id: { $in: toDelete } });
  }
  console.log(`  ${label}: removed ${toDelete.length} duplicate(s)`);
  return toDelete.length;
};

const cleanup = async () => {
  await connectDB();
  console.log('\n🧹 Starting live cleanup...\n');

  // 1. Remove demo seed users
  const demoResult = await User.deleteMany({
    $or: [
      { username: { $in: DEMO_USERNAMES } },
      { email: { $in: DEMO_EMAILS } },
      { email: /@company\.com$/i },
    ],
  });
  console.log(`Removed demo users: ${demoResult.deletedCount}`);

  // 2. Deduplicate users by email / username / employeeId (keep oldest)
  const users = await User.find().sort({ createdAt: 1 });
  const keepIds = new Set();
  const dropIds = [];
  const emailSeen = new Set();
  const usernameSeen = new Set();
  const empIdSeen = new Set();

  for (const u of users) {
    const email = (u.email || '').toLowerCase();
    const username = (u.username || '').toLowerCase();
    const empId = u.employeeId || '';
    let isDup = false;

    if (email && emailSeen.has(email)) isDup = true;
    if (username && usernameSeen.has(username)) isDup = true;
    if (empId && empIdSeen.has(empId)) isDup = true;

    if (isDup) {
      dropIds.push(u._id);
    } else {
      keepIds.add(u._id.toString());
      if (email) emailSeen.add(email);
      if (username) usernameSeen.add(username);
      if (empId) empIdSeen.add(empId);
    }
  }

  if (dropIds.length) {
    await User.deleteMany({ _id: { $in: dropIds } });
  }
  console.log(`Removed duplicate users: ${dropIds.length}`);

  // 3. Ensure single live admin exists
  let admin = await User.findOne({
    $or: [
      { username: LIVE_ADMIN.username },
      { email: LIVE_ADMIN.email },
      { role: 'admin', isActive: true },
    ],
  });

  const password = await hashPassword(LIVE_ADMIN.password);

  if (admin) {
    admin.name = LIVE_ADMIN.name;
    admin.email = LIVE_ADMIN.email;
    admin.username = LIVE_ADMIN.username;
    admin.phone = LIVE_ADMIN.phone;
    admin.employeeId = LIVE_ADMIN.employeeId;
    admin.password = password;
    admin.role = 'admin';
    admin.isActive = true;
    admin.mustChangePassword = false;
    await admin.save();
    console.log(`Updated live admin: ${admin.username}`);
  } else {
    admin = await User.create({
      ...LIVE_ADMIN,
      password,
      role: 'admin',
      department: 'Management',
      designation: 'Administrator',
      joiningDate: new Date(),
      mustChangePassword: false,
      isActive: true,
    });
    console.log(`Created live admin: ${admin.username}`);
  }

  // Remove any other admin accounts
  const extraAdmins = await User.deleteMany({
    role: 'admin',
    _id: { $ne: admin._id },
  });
  console.log(`Removed extra admin accounts: ${extraAdmins.deletedCount}`);

  // 4. Remove inactive users (soft-deleted)
  const inactive = await User.deleteMany({ isActive: false });
  console.log(`Removed inactive users: ${inactive.deletedCount}`);

  // 5. Deduplicate attendance (employee + date)
  await removeDuplicatesByKey(Attendance, ['employee', 'date'], 'Attendance');

  // Fix wrong weekend status for Saturdays (Mon–Sat work week; only Sunday = weekend)
  const weekendRows = await Attendance.find({ status: 'weekend' });
  let saturdayFix = 0;
  for (const row of weekendRows) {
    const day = new Date(row.date).getDay(); // 0 = Sunday
    if (day !== 0) {
      row.status = 'absent';
      await row.save();
      saturdayFix += 1;
    }
  }
  console.log(`Fixed weekend status records: ${saturdayFix}`);

  // 6. Deduplicate other collections
  await removeDuplicatesByKey(WorkLog, ['employee', 'date'], 'Work logs');
  await removeDuplicatesByKey(Holiday, ['date', 'name'], 'Holidays');

  // 7. Remove orphaned data pointing at deleted users
  const validUserIds = (await User.find().select('_id')).map((u) => u._id);

  const notifOrphans = await Notification.deleteMany({ recipient: { $nin: validUserIds } });
  const attOrphans = await Attendance.deleteMany({ employee: { $nin: validUserIds } });
  const leaveOrphans = await LeaveRequest.deleteMany({ employee: { $nin: validUserIds } });
  const logOrphans = await ActivityLog.deleteMany({ user: { $nin: validUserIds } });
  const workOrphans = await WorkLog.deleteMany({ employee: { $nin: validUserIds } });
  const timeOrphans = await Timesheet.deleteMany({ employee: { $nin: validUserIds } });
  const targetOrphans = await DailyTarget.deleteMany({ employee: { $nin: validUserIds } });
  const docOrphans = await Document.deleteMany({ employee: { $nin: validUserIds } });
  const noteOrphans = await Note.deleteMany({ user: { $nin: validUserIds } });

  console.log(`Removed orphaned attendance: ${attOrphans.deletedCount}`);
  console.log(`Removed orphaned leaves: ${leaveOrphans.deletedCount}`);
  console.log(`Removed orphaned notifications: ${notifOrphans.deletedCount}`);
  console.log(`Removed orphaned activity logs: ${logOrphans.deletedCount}`);
  console.log(`Removed orphaned work logs: ${workOrphans.deletedCount}`);
  console.log(`Removed orphaned timesheets: ${timeOrphans.deletedCount}`);
  console.log(`Removed orphaned targets: ${targetOrphans.deletedCount}`);
  console.log(`Removed orphaned documents: ${docOrphans.deletedCount}`);
  console.log(`Removed orphaned notes: ${noteOrphans.deletedCount}`);

  // Remove demo project/tasks if only seed data
  const demoProjects = await Project.deleteMany({
    $or: [{ name: 'EWMS Platform' }, { clientName: 'Internal' }],
  });
  console.log(`Removed demo projects: ${demoProjects.deletedCount}`);

  // Remove tasks assigned to deleted users (keep unassigned / admin-created backlog)
  const remainingUsers = await User.find().select('_id');
  const remainingIds = remainingUsers.map((u) => u._id);
  const demoTasks = await Task.deleteMany({
    assignedTo: { $exists: true, $ne: null, $nin: remainingIds },
  });
  console.log(`Removed tasks for deleted users: ${demoTasks.deletedCount}`);

  // Clean subtasks/comments for missing tasks
  const taskIds = (await Task.find().select('_id')).map((t) => t._id);
  await SubTask.deleteMany({ task: { $nin: taskIds } });
  await Comment.deleteMany({ task: { $nin: taskIds } });

  // Ensure single settings doc
  const settingsList = await Settings.find().sort({ createdAt: 1 });
  if (settingsList.length > 1) {
    const keep = settingsList[0]._id;
    await Settings.deleteMany({ _id: { $ne: keep } });
    console.log(`Removed duplicate settings: ${settingsList.length - 1}`);
  }
  if (settingsList.length === 0) {
    await Settings.create({
      companyName: 'MUTHURA.IN',
      workingHours: { start: '09:00', end: '18:00', fullDayHours: 8, halfDayHours: 4 },
      lunchDuration: 60,
      timezone: 'Asia/Kolkata',
      loginUrl: process.env.FRONTEND_URL
        ? `${process.env.FRONTEND_URL}/login`
        : 'http://localhost:3001/login',
    });
    console.log('Created company settings');
  } else {
    await Settings.findByIdAndUpdate(settingsList[0]._id, {
      companyName: 'MUTHURA.IN',
    });
  }

  // Remove demo announcements
  await Announcement.deleteMany({ title: 'Welcome to EWMS' });

  const finalUsers = await User.find().select('name email username role isActive');
  console.log('\n✅ Cleanup complete. Remaining users:');
  finalUsers.forEach((u) => {
    console.log(`  - ${u.role}: ${u.username} (${u.email}) active=${u.isActive}`);
  });
  console.log('\nLive admin login:');
  console.log(`  Username: ${LIVE_ADMIN.username}`);
  console.log(`  Password: ${LIVE_ADMIN.password}\n`);

  process.exit(0);
};

cleanup().catch((err) => {
  console.error('Cleanup failed:', err);
  process.exit(1);
});
