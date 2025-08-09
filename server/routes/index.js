const express = require('express');
const router = express.Router();

// Import all route files
const authRoutes = require('./auth');
const userRoutes = require('./users');
const boardRoutes = require('./boards');
const columnRoutes = require('./columns');
const taskRoutes = require('./tasks');
const notificationRoutes = require('./notifications');

// Mount routes
router.use('/api/auth', authRoutes);
router.use('/api/users', userRoutes);
router.use('/api/boards', boardRoutes);
router.use('/api/columns', columnRoutes);
router.use('/api/tasks', taskRoutes);
router.use('/api/notifications', notificationRoutes);

module.exports = router;