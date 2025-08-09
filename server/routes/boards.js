const express = require('express');
const router = express.Router();
const {
  getBoards,
  getBoard,
  createBoard,
  updateBoard,
  deleteBoard,
  addCollaborator,
  removeCollaborator
} = require('../controllers/boards');
const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getBoards)
  .post(createBoard);

router.route('/:id')
  .get(getBoard)
  .put(updateBoard)
  .delete(deleteBoard);

router.route('/:id/collaborators')
  .post(addCollaborator)
  .delete(removeCollaborator);

module.exports = router;