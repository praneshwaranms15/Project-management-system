
const mongoose = require('mongoose');

const sparkOfTheDaySchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      trim: true,
    },
    quote: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      default: '',
    },
    author: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

sparkOfTheDaySchema.index({ date: 1 }, { unique: true });

module.exports = mongoose.model('SparkOfTheDay', sparkOfTheDaySchema);
