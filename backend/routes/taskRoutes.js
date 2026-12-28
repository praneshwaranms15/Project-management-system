const express = require('express');
const { body } = require('express-validator');
const taskController = require('../controllers/taskController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');

const router = express.Router();

router.use(protect);

router.get('/kanban', taskController.getKanban);
router.put('/reorder', taskController.reorderTasks);

router.post(
  '/',
  authorize('admin'),
  upload.single('attachment'),
  [body('name').notEmpty().withMessage('Task name is required')],
  validate,
  taskController.createTask
);

router.get('/', taskController.getTasks);
router.get('/:id', taskController.getTask);
router.put('/:id', upload.single('screenshot'), taskController.updateTask);
router.delete('/:id', authorize('admin'), taskController.deleteTask);

router.post('/:id/comments', taskController.addComment);
router.post('/:id/subtasks', taskController.createSubTask);
router.put('/subtasks/:subtaskId', taskController.updateSubTask);
router.delete('/subtasks/:subtaskId', taskController.deleteSubTask);

module.exports = router;
