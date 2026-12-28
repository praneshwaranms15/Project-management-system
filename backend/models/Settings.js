const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    companyName: { type: String, default: 'Company Inc.' },
    logo: { type: String, default: '' },
    workingHours: {
      start: { type: String, default: '09:00' },
      end: { type: String, default: '18:00' },
      fullDayHours: { type: Number, default: 8 },
      halfDayHours: { type: Number, default: 4 },
    },
    lunchDuration: { type: Number, default: 60 },
    timezone: { type: String, default: 'Asia/Kolkata' },
    smtp: {
      host: { type: String, default: 'smtp.gmail.com' },
      port: { type: Number, default: 587 },
      secure: { type: Boolean, default: false },
      user: String,
      pass: String,
      fromEmail: String,
      fromName: String,
    },
    passwordPolicy: {
      minLength: { type: Number, default: 8 },
      requireUppercase: { type: Boolean, default: true },
      requireLowercase: { type: Boolean, default: true },
      requireNumber: { type: Boolean, default: true },
      requireSpecial: { type: Boolean, default: true },
    },
    lateThresholdMinutes: { type: Number, default: 15 },
    autoLogoutMinutes: { type: Number, default: 30 },
    loginUrl: { type: String, default: 'http://localhost:3000/login' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
