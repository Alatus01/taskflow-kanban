const express = require('express');
const router = express.Router();
const {
  getColumns,
  createColumn,
  updateColumn,
  deleteColumn,
  reorderColumns
} = require('../controllers/columns');
const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getColumns)
  .post(createColumn);

router.route('/:id')
  .put(updateColumn)
  .delete(deleteColumn);

router.put('/:boardId/reorder', reorderColumns);

module.exports = router;