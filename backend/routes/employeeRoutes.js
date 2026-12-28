const express = require('express');
const employeeController = require('../controllers/employeeController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.use(protect);

router.get('/rankings', employeeController.getRankings);
router.get('/performance/me', employeeController.getPerformance);
router.put('/profile', upload.single('profileImage'), employeeController.updateProfile);
router.post('/documents', upload.single('document'), employeeController.uploadDocument);
router.get('/documents', employeeController.getDocuments);

router.get('/', authorize('admin'), employeeController.getEmployees);
router.get('/:id', authorize('admin'), employeeController.getEmployee);
router.put('/:id', authorize('admin'), upload.single('profileImage'), employeeController.updateEmployee);
router.delete('/:id', authorize('admin'), employeeController.deleteEmployee);
router.get('/:id/performance', authorize('admin'), employeeController.getPerformance);
router.post('/:id/documents', authorize('admin'), upload.single('document'), employeeController.uploadDocument);
router.get('/:id/documents', authorize('admin'), employeeController.getDocuments);

module.exports = router;
