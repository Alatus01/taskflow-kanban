const express = require('express');
const router = express.Router();
const {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  reorderTask,
  moveTask,
  addAttachment,
  removeAttachment,
  generateAISummary
} = require('../controllers/tasks');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);

router.route('/')
  .get(getTasks)
  .post(createTask);

router.route('/:id')
  .get(getTask)
  .put(updateTask)
  .delete(deleteTask);

router.put('/:id/reorder', reorderTask);
router.put('/:id/move', moveTask);
router.post('/:id/attachments', upload.array('files', 5), addAttachment);
router.delete('/:id/attachments/:attachmentId', removeAttachment);
router.get('/:id/ai-summary', generateAISummary);

module.exports = router;