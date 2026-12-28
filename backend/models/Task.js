const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  action: String,
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  details: String,
  timestamp: { type: Date, default: Date.now },
});

const taskSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'testing', 'completed', 'blocked'],
      default: 'pending',
    },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    estimatedHours: { type: Number, default: 0 },
    actualHours: { type: Number, default: 0 },
    startDate: { type: Date },
    endDate: { type: Date },
    completedAt: { type: Date },
    attachments: [{ filename: String, path: String, uploadedAt: { type: Date, default: Date.now } }],
    screenshots: [{ filename: String, path: String, uploadedAt: { type: Date, default: Date.now } }],
    completionNotes: { type: String },
    dependencies: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Task' }],
    isRecurring: { type: Boolean, default: false },
    recurringPattern: {
      frequency: { type: String, enum: ['daily', 'weekly', 'monthly'] },
      interval: { type: Number, default: 1 },
      endDate: Date,
    },
    order: { type: Number, default: 0 },
    activityLog: [activityLogSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

taskSchema.index({ name: 'text', description: 'text' });
taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ project: 1, status: 1 });
taskSchema.index({ endDate: 1 });
taskSchema.index({ status: 1, priority: 1 });

module.exports = mongoose.model('Task', taskSchema);
