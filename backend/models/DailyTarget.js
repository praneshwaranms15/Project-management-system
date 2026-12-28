const mongoose = require('mongoose');

const dailyTargetSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true },
    target: { type: String, required: true },
    isCompleted: { type: Boolean, default: false },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

dailyTargetSchema.index({ employee: 1, date: 1 });

module.exports = mongoose.model('DailyTarget', dailyTargetSchema);
