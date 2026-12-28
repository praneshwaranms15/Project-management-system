const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    content: { type: String },
    color: { type: String, default: '#fff59d' },
    isSticky: { type: Boolean, default: false },
    position: { x: { type: Number, default: 0 }, y: { type: Number, default: 0 } },
  },
  { timestamps: true }
);

noteSchema.index({ user: 1, isSticky: 1 });

module.exports = mongoose.model('Note', noteSchema);
