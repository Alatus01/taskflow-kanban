const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Please add a title'],
        trim: true,
        maxlength: [100, 'Title cannot be more than 100 characters'],
    },
    description: {
        type: String,
        maxlength: [1000, 'Description cannot be more than 1000 characters'],
    },
    column: {
        type: mongoose.Schema.ObjectId,
        ref: 'Column',
        required: true,
    },
    board: {
        type: mongoose.Schema.ObjectId,
        ref: 'Board',
        required: true,
    },
    createdBy: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true,
    },
    assignedTo: [
        {
            type: mongoose.Schema.ObjectId,
            ref: 'User',
        },
    ],
    dueDate: {
        type: Date,
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium',
    },
    labels: [
        {
            type: String,
        },
    ],
    attachments: [
        {
            url: String,
            type: {
                type: String,
                enum: ['image', 'video', 'audio', 'document', 'other'],
            },
            name: String,
        },
    ],
    customFields: [
        {
            fieldId: mongoose.Schema.ObjectId,
            value: mongoose.Schema.Types.Mixed,
        },
    ],
    comments: [
        {
            type: mongoose.Schema.ObjectId,
            ref: 'Comment',
        },
    ],
    aiSummary: {
        type: String,
    },
    order: {
        type: Number,
        required: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('Task', TaskSchema);