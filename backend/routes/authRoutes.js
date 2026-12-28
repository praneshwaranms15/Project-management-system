const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');

const router = express.Router();

/**
 * @swagger
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login with username and password
 *     security: []
 */
router.post(
  '/login',
  [
    body('username').notEmpty().withMessage('Username is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  authController.login
);

router.post('/refresh-token', authController.refreshToken);

router.post(
  '/forgot-password',
  [body('email').isEmail().withMessage('Valid email is required')],
  validate,
  authController.forgotPassword
);

router.post(
  '/reset-password',
  [
    body('email').isEmail(),
    body('otp').notEmpty(),
    body('newPassword').isLength({ min: 8 }),
  ],
  validate,
  authController.resetPassword
);

router.post(
  '/employees',
  protect,
  authorize('admin'),
  upload.single('profileImage'),
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('employeeId').notEmpty().withMessage('Employee ID is required'),
  ],
  validate,
  authController.createEmployee
);

router.post('/logout', protect, authController.logout);
router.post('/change-password', protect, authController.changePassword);
router.get('/me', protect, authController.getMe);
router.get('/login-history', protect, authController.getLoginHistory);

module.exports = router;
