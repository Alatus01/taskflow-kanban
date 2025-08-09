const Board = require('../models/Board');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');

// @desc    Get all boards
// @route   GET /api/boards
// @access  Private
exports.getBoards = asyncHandler(async (req, res, next) => {
  const boards = await Board.find({
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  }).populate('owner collaborators', 'name email avatar');

  res.status(200).json({
    success: true,
    count: boards.length,
    data: boards
  });
});

// @desc    Get single board
// @route   GET /api/boards/:id
// @access  Private
exports.getBoard = asyncHandler(async (req, res, next) => {
  const board = await Board.findOne({
    _id: req.params.id,
    $or: [
      { owner: req.user.id },
      { collaborators: req.user.id }
    ]
  }).populate('owner collaborators columns', 'name title order');

  if (!board) {
    return next(
      new ErrorResponse(`Board not found with id of ${req.params.id}`, 404)
    );
  }

  res.status(200).json({
    success: true,
    data: board
  });
});

// @desc    Create new board
// @route   POST /api/boards
// @access  Private
exports.createBoard = asyncHandler(async (req, res, next) => {
  req.body.owner = req.user.id;

  const board = await Board.create(req.body);

  res.status(201).json({
    success: true,
    data: board
  });
});

// @desc    Update board
// @route   PUT /api/boards/:id
// @access  Private
exports.updateBoard = asyncHandler(async (req, res, next) => {
  let board = await Board.findById(req.params.id);

  if (!board) {
    return next(
      new ErrorResponse(`Board not found with id of ${req.params.id}`, 404)
    );
  }

  // Make sure user is board owner
  if (board.owner.toString() !== req.user.id) {
    return next(
      new ErrorResponse(
        `User ${req.user.id} is not authorized to update this board`,
        401
      )
    );
  }

  board = await Board.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  res.status(200).json({
    success: true,
    data: board
  });
});

// @desc    Delete board
// @route   DELETE /api/boards/:id
// @access  Private
exports.deleteBoard = asyncHandler(async (req, res, next) => {
  const board = await Board.findById(req.params.id);

  if (!board) {
    return next(
      new ErrorResponse(`Board not found with id of ${req.params.id}`, 404)
    );
  }

  // Make sure user is board owner
  if (board.owner.toString() !== req.user.id) {
    return next(
      new ErrorResponse(
        `User ${req.user.id} is not authorized to delete this board`,
        401
      )
    );
  }

  await board.remove();

  res.status(200).json({
    success: true,
    data: {}
  });
});

// @desc    Add collaborator to board
// @route   POST /api/boards/:id/collaborators
// @access  Private
exports.addCollaborator = asyncHandler(async (req, res, next) => {
  const board = await Board.findById(req.params.id);

  if (!board) {
    return next(
      new ErrorResponse(`Board not found with id of ${req.params.id}`, 404)
    );
  }

  // Make sure user is board owner
  if (board.owner.toString() !== req.user.id) {
    return next(
      new ErrorResponse(
        `User ${req.user.id} is not authorized to modify this board`,
        401
      )
    );
  }

  // Check if user is already a collaborator
  if (board.collaborators.includes(req.body.userId)) {
    return next(
      new ErrorResponse(
        `User ${req.body.userId} is already a collaborator`,
        400
      )
    );
  }

  board.collaborators.push(req.body.userId);
  await board.save();

  res.status(200).json({
    success: true,
    data: board
  });
});

// @desc    Remove collaborator from board
// @route   DELETE /api/boards/:id/collaborators
// @access  Private
exports.removeCollaborator = asyncHandler(async (req, res, next) => {
  const board = await Board.findById(req.params.id);

  if (!board) {
    return next(
      new ErrorResponse(`Board not found with id of ${req.params.id}`, 404)
    );
  }

  // Make sure user is board owner
  if (board.owner.toString() !== req.user.id) {
    return next(
      new ErrorResponse(
        `User ${req.user.id} is not authorized to modify this board`,
        401
      )
    );
  }

  board.collaborators = board.collaborators.filter(
    collaborator => collaborator.toString() !== req.body.userId
  );

  await board.save();

  res.status(200).json({
    success: true,
    data: board
  });
});