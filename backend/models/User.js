const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  token: String,
  ipAddress: String,
  userAgent: String,
  device: String,
  loginAt: { type: Date, default: Date.now },
  logoutAt: Date,
  isActive: { type: Boolean, default: true },
});

const userSchema = new mongoose.Schema(
  {
    employeeId: { type: String, unique: true, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin', 'employee'], default: 'employee' },
    department: { type: String, trim: true },
    designation: { type: String, trim: true },
    joiningDate: { type: Date },
    profileImage: { type: String, default: '' },
    dateOfBirth: { type: Date },
    address: {
      street: String,
      city: String,
      state: String,
      zip: String,
      country: String,
    },
    emergencyContact: {
      name: String,
      phone: String,
      relation: String,
    },
    isActive: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: true },
    refreshToken: { type: String, select: false },
    otp: { type: String, select: false },
    otpExpiry: { type: Date, select: false },
    leaveBalance: {
      casual: { type: Number, default: 12 },
      sick: { type: Number, default: 10 },
      permission: { type: Number, default: 5 },
      wfh: { type: Number, default: 20 },
    },
    sessions: [sessionSchema],
    loginHistory: [
      {
        ipAddress: String,
        userAgent: String,
        device: String,
        loginAt: { type: Date, default: Date.now },
        success: Boolean,
      },
    ],
    lastLogin: Date,
    performanceScore: { type: Number, default: 0 },
  },
  { timestamps: true }
);

userSchema.index({ name: 'text', email: 'text', employeeId: 'text', department: 'text' });
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ department: 1 });

module.exports = mongoose.model('User', userSchema);
