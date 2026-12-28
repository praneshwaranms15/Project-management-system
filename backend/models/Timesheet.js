const mongoose = require('mongoose');

const timesheetSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
    date: { type: Date, required: true },
    hours: { type: Number, required: true, min: 0, max: 24 },
    description: String,
  },
  { timestamps: true }
);

timesheetSchema.index({ employee: 1, date: 1 });

module.exports = mongoose.model('Timesheet', timesheetSchema);
