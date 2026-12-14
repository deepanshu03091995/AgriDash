import { Router } from 'express';
import { body, param } from 'express-validator';
import { register, login, me, listUsers, updateRole } from '../controllers/authController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { ROLES } from '../models/User.js';

const router = Router();

const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

// Public registration always creates a 'worker' account; admins promote via PATCH /users/:id/role
// Stricter rate limit applies only to credential endpoints, not to /me
router.post('/register', authLimiter, registerValidation, validate, register);
router.post(
  '/login',
  authLimiter,
  [body('email').isEmail().withMessage('A valid email is required').normalizeEmail(), body('password').notEmpty().withMessage('Password is required')],
  validate,
  login,
);

router.get('/me', protect, me);
router.get('/users', protect, authorize('admin'), listUsers);
router.patch(
  '/users/:id/role',
  protect,
  authorize('admin'),
  [param('id').isMongoId().withMessage('Invalid user id'), body('role').isIn(ROLES).withMessage('Invalid role')],
  validate,
  updateRole,
);

export default router;
