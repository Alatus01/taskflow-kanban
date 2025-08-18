const Column = require('../models/Column');
const Board = require('../models/Board');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');

// @desc    Get all columns
// @route   GET /api/columns
// @access  Private
exports.getColumns = asyncHandler(async (req, res, next) => {
  const columns = await Column.find({ board: req.params.boardId })
    .sort('order')
    .populate('tasks');

  res.status(200).json({
    success: true,
    count: columns.length,
    data: columns
  });
});

// @desc    Create column
// @route   POST /api/columns
// @access  Private
exports.createColumn = asyncHandler(async (req, res, next) => {
  // Verify board exists and user has access
  const board = await Board.findOne({
    _id: req.body.board,
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  });

  if (!board) {
    return next(
      new ErrorResponse(`Board not found with id of ${req.body.board}`, 404)
    );
  }

  // Set order to last if not provided
  if (!req.body.order) {
    const lastColumn = await Column.findOne({ board: req.body.board })
      .sort('-order')
      .select('order');
    req.body.order = lastColumn ? lastColumn.order + 1 : 0;
  }

  const column = await Column.create(req.body);

  // Add column to board
  board.columns.push(column._id);
  await board.save();

  res.status(201).json({
    success: true,
    data: column
  });
});

// @desc    Update column
// @route   PUT /api/columns/:id
// @access  Private
exports.updateColumn = asyncHandler(async (req, res, next) => {
  let column = await Column.findById(req.params.id).populate('board');

  if (!column) {
    return next(
      new ErrorResponse(`Column not found with id of ${req.params.id}`, 404)
    );
  }

  // Verify user has access to the board
  const board = await Board.findOne({
    _id: column.board,
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  });

  if (!board) {
    return next(
      new ErrorResponse(`Not authorized to update this column`, 401)
    );
  }

  column = await Column.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  res.status(200).json({
    success: true,
    data: column
  });
});

// @desc    Delete column
// @route   DELETE /api/columns/:id
// @access  Private
exports.deleteColumn = asyncHandler(async (req, res, next) => {
  const column = await Column.findById(req.params.id).populate('board');

  if (!column) {
    return next(
      new ErrorResponse(`Column not found with id of ${req.params.id}`, 404)
    );
  }

  // Verify user has access to the board
  const board = await Board.findOne({
    _id: column.board,
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  });

  if (!board) {
    return next(
      new ErrorResponse(`Not authorized to delete this column`, 401)
    );
  }

  // Remove column from board
  board.columns.pull(column._id);
  await board.save();

  await column.remove();

  res.status(200).json({
    success: true,
    data: {}
  });
});

// @desc    Reorder columns
// @route   PUT /api/columns/:boardId/reorder
// @access  Private
exports.reorderColumns = asyncHandler(async (req, res, next) => {
  const { columns } = req.body;

  // Verify user has access to the board
  const board = await Board.findOne({
    _id: req.params.boardId,
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  });

  if (!board) {
    return next(
      new ErrorResponse(`Not authorized to modify this board`, 401)
    );
  }

  const bulkOps = columns.map((columnId, index) => ({
    updateOne: {
      filter: { _id: columnId, board: req.params.boardId },
      update: { $set: { order: index } }
    }
  }));

  await Column.bulkWrite(bulkOps);

  res.status(200).json({
    success: true,
    data: columns
  });
});