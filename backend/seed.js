/**
 * Live-safe seed: creates admin + settings only if missing.
 * Does NOT wipe production data. Does NOT create demo employees.
 *
 * Usage: npm run seed
 */
require('dotenv').config();
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);
const connectDB = require('./config/db');
const User = require('./models/User');
const Settings = require('./models/Settings');
const Holiday = require('./models/Holiday');
const { hashPassword } = require('./utils/password');

const LIVE_ADMIN = {
  employeeId: 'EMP001',
  name: 'Anushya',
  email: 'anushya@gmail.com',
  phone: '9047754194',
  username: 'anushya@gmail.com',
  passwordPlain: '9047754194',
};

const seed = async () => {
  try {
    await connectDB();

    const password = await hashPassword(LIVE_ADMIN.passwordPlain);

    let admin = await User.findOne({
      $or: [{ username: LIVE_ADMIN.username }, { email: LIVE_ADMIN.email }],
    });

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
      console.log('Admin updated (existing account kept).');
    } else {
      admin = await User.create({
        employeeId: LIVE_ADMIN.employeeId,
        name: LIVE_ADMIN.name,
        email: LIVE_ADMIN.email,
        phone: LIVE_ADMIN.phone,
        username: LIVE_ADMIN.username,
        password,
        role: 'admin',
        department: 'Management',
        designation: 'Administrator',
        joiningDate: new Date(),
        mustChangePassword: false,
        isActive: true,
      });
      console.log('Admin created.');
    }

    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({
        companyName: 'MUTHURA.IN',
        workingHours: { start: '09:00', end: '18:00', fullDayHours: 8, halfDayHours: 4 },
        lunchDuration: 60,
        timezone: 'Asia/Kolkata',
        loginUrl: process.env.FRONTEND_URL
          ? `${process.env.FRONTEND_URL}/login`
          : 'http://localhost:3001/login',
      });
      console.log('Settings created.');
    } else {
      settings.companyName = settings.companyName || 'MUTHURA.IN';
      await settings.save();
    }

    const year = new Date().getFullYear();
    const holidays = [
      { name: 'New Year', date: new Date(`${year}-01-01`) },
      { name: 'Republic Day', date: new Date(`${year}-01-26`) },
      { name: 'Independence Day', date: new Date(`${year}-08-15`) },
      { name: 'Christmas', date: new Date(`${year}-12-25`) },
    ];

    for (const h of holidays) {
      const exists = await Holiday.findOne({ name: h.name, date: h.date });
      if (!exists) {
        await Holiday.create({ ...h, createdBy: admin._id });
      }
    }

    console.log('\n✅ Live seed ready (no demo employees, no data wipe).\n');
    console.log('Admin Login:');
    console.log(`  Username: ${LIVE_ADMIN.username}`);
    console.log(`  Password: ${LIVE_ADMIN.passwordPlain}\n`);
    console.log('To remove duplicates before go-live, run: npm run cleanup\n');

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seed();
