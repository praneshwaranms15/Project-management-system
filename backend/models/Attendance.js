const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true },
    checkIn: Date,
    lunchOut: Date,
    lunchIn: Date,
    checkOut: Date,
    totalWorkingHours: { type: Number, default: 0 },
    lunchDuration: { type: Number, default: 0 },
    isLate: { type: Boolean, default: false },
    isEarlyCheckout: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['present', 'half_day', 'absent', 'weekend', 'holiday'],
      default: 'absent',
    },
    notes: String,
    editedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isManualEdit: { type: Boolean, default: false },
  },
  { timestamps: true }
);

attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1, status: 1 });
attendanceSchema.index({ employee: 1, status: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
