const mongoose = require('mongoose');

const ColumnSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a title'],
    trim: true,
    maxlength: [50, 'Title cannot be more than 50 characters'],
  },
  board: {
    type: mongoose.Schema.ObjectId,
    ref: 'Board',
    required: true,
  },
  tasks: [
    {
      type: mongoose.Schema.ObjectId,
      ref: 'Task',
    },
  ],
  order: {
    type: Number,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Column', ColumnSchema);