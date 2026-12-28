const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['pan', 'aadhar', 'resume', 'certificate', 'other'],
      required: true,
    },
    title: { type: String, required: true },
    filename: { type: String, required: true },
    path: { type: String, required: true },
    mimeType: String,
    size: Number,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

documentSchema.index({ employee: 1, type: 1 });

module.exports = mongoose.model('Document', documentSchema);
