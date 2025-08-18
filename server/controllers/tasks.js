const Task = require('../models/Task');
const Column = require('../models/Column');
const Board = require('../models/Board');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const { generateTaskSummary } = require('../utils/aiHelper');

// @desc    Get all tasks
// @route   GET /api/tasks
// @access  Private
exports.getTasks = asyncHandler(async (req, res, next) => {
  // Check if user has access to the board
  const board = await Board.findOne({
    _id: req.query.board,
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  });

  if (!board) {
    return next(
      new ErrorResponse(`Not authorized to access these tasks`, 401)
    );
  }

  const tasks = await Task.find({ board: req.query.board })
    .sort('order')
    .populate('assignedTo createdBy', 'name email avatar');

  res.status(200).json({
    success: true,
    count: tasks.length,
    data: tasks
  });
});

// @desc    Get single task
// @route   GET /api/tasks/:id
// @access  Private
exports.getTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id)
    .populate('assignedTo createdBy', 'name email avatar')
    .populate({
      path: 'column',
      select: 'title'
    });

  if (!task) {
    return next(
      new ErrorResponse(`Task not found with id of ${req.params.id}`, 404)
    );
  }

  // Check if user has access to the board
  const board = await Board.findOne({
    _id: task.board,
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  });

  if (!board) {
    return next(
      new ErrorResponse(`Not authorized to access this task`, 401)
    );
  }

  res.status(200).json({
    success: true,
    data: task
  });
});

// @desc    Create task
// @route   POST /api/tasks
// @access  Private
exports.createTask = asyncHandler(async (req, res, next) => {
  // Check if user has access to the column
  const column = await Column.findById(req.body.column).populate('board');

  if (!column) {
    return next(
      new ErrorResponse(`Column not found with id of ${req.body.column}`, 404)
    );
  }

  const board = await Board.findOne({
    _id: column.board,
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  });

  if (!board) {
    return next(
      new ErrorResponse(`Not authorized to create tasks in this board`, 401)
    );
  }

  req.body.createdBy = req.user.id;
  req.body.board = column.board;

  // Set order to last if not provided
  if (!req.body.order) {
    const lastTask = await Task.findOne({ column: req.body.column })
      .sort('-order')
      .select('order');
    req.body.order = lastTask ? lastTask.order + 1 : 0;
  }

  const task = await Task.create(req.body);

  // Add task to column
  column.tasks.push(task._id);
  await column.save();

  res.status(201).json({
    success: true,
    data: task
  });
});

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private
exports.updateTask = asyncHandler(async (req, res, next) => {
  let task = await Task.findById(req.params.id);

  if (!task) {
    return next(
      new ErrorResponse(`Task not found with id of ${req.params.id}`, 404)
    );
  }

  // Check if user has access to the board
  const board = await Board.findOne({
    _id: task.board,
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  });

  if (!board) {
    return next(
      new ErrorResponse(`Not authorized to update this task`, 401)
    );
  }

  task = await Task.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  res.status(200).json({
    success: true,
    data: task
  });
});

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private
exports.deleteTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    return next(
      new ErrorResponse(`Task not found with id of ${req.params.id}`, 404)
    );
  }

  // Check if user has access to the board
  const board = await Board.findOne({
    _id: task.board,
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  });

  if (!board) {
    return next(
      new ErrorResponse(`Not authorized to delete this task`, 401)
    );
  }

  // Remove task from column
  await Column.updateOne(
    { _id: task.column },
    { $pull: { tasks: task._id } }
  );

  await task.remove();

  res.status(200).json({
    success: true,
    data: {}
  });
});

// @desc    Reorder task within column
// @route   PUT /api/tasks/:id/reorder
// @access  Private
exports.reorderTask = asyncHandler(async (req, res, next) => {
  const { columnId, newIndex } = req.body;

  const task = await Task.findById(req.params.id);

  if (!task) {
    return next(
      new ErrorResponse(`Task not found with id of ${req.params.id}`, 404)
    );
  }

  // Check if user has access to the board
  const board = await Board.findOne({
    _id: task.board,
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  });

  if (!board) {
    return next(
      new ErrorResponse(`Not authorized to modify this task`, 401)
    );
  }

  // Update task order
  task.order = newIndex;
  await task.save();

  res.status(200).json({
    success: true,
    data: task
  });
});

// @desc    Move task to another column
// @route   PUT /api/tasks/:id/move
// @access  Private
exports.moveTask = asyncHandler(async (req, res, next) => {
  const { newColumnId, newIndex } = req.body;

  const task = await Task.findById(req.params.id);
  if (!task) {
    return next(
      new ErrorResponse(`Task not found with id of ${req.params.id}`, 404)
    );
  }

  // Check if user has access to source board
  const sourceBoard = await Board.findOne({
    _id: task.board,
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  });

  if (!sourceBoard) {
    return next(
      new ErrorResponse(`Not authorized to modify this task`, 401)
    );
  }

  // Check if new column exists and belongs to same board
  const newColumn = await Column.findOne({
    _id: newColumnId,
    board: task.board
  });

  if (!newColumn) {
    return next(
      new ErrorResponse(`Column not found or invalid`, 404)
    );
  }

  // Remove task from old column
  await Column.updateOne(
    { _id: task.column },
    { $pull: { tasks: task._id } }
  );

  // Add task to new column
  await Column.updateOne(
    { _id: newColumnId },
    { $push: { tasks: task._id } }
  );

  // Update task
  task.column = newColumnId;
  task.order = newIndex;
  await task.save();

  res.status(200).json({
    success: true,
    data: task
  });
});

// @desc    Add attachment to task
// @route   POST /api/tasks/:id/attachments
// @access  Private
exports.addAttachment = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    return next(
      new ErrorResponse(`Task not found with id of ${req.params.id}`, 404)
    );
  }

  // Check if user has access to the board
  const board = await Board.findOne({
    _id: task.board,
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  });

  if (!board) {
    return next(
      new ErrorResponse(`Not authorized to modify this task`, 401)
    );
  }

  if (!req.files) {
    return next(
      new ErrorResponse(`Please upload at least one file`, 400)
    );
  }

  const attachments = req.files.map(file => ({
    url: file.path,
    type: file.mimetype.split('/')[0], // image, video, audio, etc.
    name: file.originalname
  }));

  task.attachments = [...task.attachments, ...attachments];
  await task.save();

  res.status(200).json({
    success: true,
    data: task
  });
});

// @desc    Remove attachment from task
// @route   DELETE /api/tasks/:id/attachments/:attachmentId
// @access  Private
exports.removeAttachment = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    return next(
      new ErrorResponse(`Task not found with id of ${req.params.id}`, 404)
    );
  }

  // Check if user has access to the board
  const board = await Board.findOne({
    _id: task.board,
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  });

  if (!board) {
    return next(
      new ErrorResponse(`Not authorized to modify this task`, 401)
    );
  }

  task.attachments = task.attachments.filter(
    attachment => attachment._id.toString() !== req.params.attachmentId
  );

  await task.save();

  res.status(200).json({
    success: true,
    data: task
  });
});

// @desc    Generate AI summary for task
// @route   GET /api/tasks/:id/ai-summary
// @access  Private
exports.generateAISummary = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id)
    .populate('assignedTo createdBy', 'name email')
    .populate({
      path: 'column',
      select: 'title'
    });

  if (!task) {
    return next(
      new ErrorResponse(`Task not found with id of ${req.params.id}`, 404)
    );
  }

  // Check if user has access to the board
  const board = await Board.findOne({
    _id: task.board,
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  });

  if (!board) {
    return next(
      new ErrorResponse(`Not authorized to access this task`, 401)
    );
  }

  const summary = await generateTaskSummary(task._id);
  task.aiSummary = summary;
  await task.save();

  res.status(200).json({
    success: true,
    data: task
  });
});