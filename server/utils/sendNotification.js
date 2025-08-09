const Notification = require('../models/Notification');
const User = require('../models/User');
const axios = require('axios');

// send notification to user
exports.sendNotification = async (useImperativeHandle, message, type, relatedTask, relatedBoard) => {
    try {
        // create notification in database
        const notification = await Notification.createNotification({
            user: userId,
            message,
            type,
            relatedTask,
            relatedBoard,
        });

        // get user to check notification preferences
        const user = await User.findById(userId);

        if (user.notificationPreferences?.email && user.email) {
            // send email notification
            await sendEmailNotification(user.email, message);
        }

        // for real-time notifications, using socket.io
        return notification;
    } catch (error) {
        console.error('Error sending notification: ', error);
    }
};

const sendEmailNotification = async (email, message) => {
    try {
        await axios.post('/api/notifications/email', {
            email,
            message,
        });
    } catch (err) {
        console.error('Error sending email: ', err);
    }
};

// check for due tasks and send reminders
exports.checkDueTasks =  async () => {
    try {
        const now = new Date();
        const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);

        const dueTasks = await  Task.find({
            dueDate: {
                $gte: now,
                $lt: oneHourFromNow,
            },
            reminderSent: { $ne: true },
        }).populate('assignedTo createdBy');

        for (const task of dueTasks) {
            const usersToNotify = [...task.assignedTo, task.createdBy];
            const uniqueUsers = [...new Set(usersToNotify.map(user => user._id.toString()))];

            for (const userId of uniqueUsers) {
                await exports.sendNotification(
                    userId,
                    `Task "$(task.title)" is due soon (${task.dueDate})`,
                    `reminder`,
                    task._id,
                    task.board
                );
            }

            task.reminderSent = true;
            await task.save();
        }
    } catch (err) {
        console.error('Error checking due tasks: ', err);
    }
};
