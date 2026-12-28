const express = require('express');
const { body } = require('express-validator');
const projectController = require('../controllers/projectController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  authorize('admin'),
  [body('name').notEmpty().withMessage('Project name is required')],
  validate,
  projectController.createProject
);

router.get('/', projectController.getProjects);
router.get('/:id', projectController.getProject);
router.put('/:id', authorize('admin'), projectController.updateProject);
router.delete('/:id', authorize('admin'), projectController.deleteProject);

module.exports = router;
