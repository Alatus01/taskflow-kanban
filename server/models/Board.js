const mongoose = require('mongoose');

const BoardSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a title'],
    trim: true,
    maxlength: [50, 'Title cannot be more than 50 characters'],
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot be more than 500 characters'],
  },
  columns: [
    {
      type: mongoose.Schema.ObjectId,
      ref: 'Column',
    },
  ],
  owner: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true,
  },
  collaborators: [
    {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
    },
  ],
  colorScheme: {
    type: String,
    enum: ['multicolor', 'monochrome'],
    default: 'multicolor',
  },
  theme: {
    type: String,
    enum: ['light', 'dark'],
    default: 'light',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Board', BoardSchema);