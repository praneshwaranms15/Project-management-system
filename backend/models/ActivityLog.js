const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    action: {
      type: String,
      enum: [
        'login',
        'logout',
        'task_created',
        'task_updated',
        'attendance',
        'leave',
        'password_changed',
        'employee_created',
        'project_created',
        'project_updated',
        'settings_updated',
        'document_uploaded',
        'other',
      ],
      required: true,
    },
    description: { type: String, required: true },
    ipAddress: String,
    userAgent: String,
    metadata: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

activityLogSchema.index({ user: 1, createdAt: -1 });
activityLogSchema.index({ action: 1, createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
