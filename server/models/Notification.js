const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true,
    },
    message: {
        type: String,
        required: [true, 'Please add a notification message'],
    },
    type: {
        type: String,
        enum: ['task', 'board', 'system', 'reminder'],
        required: true,
    },
    relatedBoard: {
        type: mongoose.Schema.ObjectId,
        ref: 'Board',
    },
    isRead: {
        type: Boolean,
        default: false,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

// static method to create a notification
NotificationSchema.statics.createNotfication = async function (data) {
    try {
        const notification = await this.create(data);
        return notification;
    } catch (error) {
        throw new Error('Error creating notification', error);
    }
};

module.exports = mongoose.model('Notification', NotificationSchema);