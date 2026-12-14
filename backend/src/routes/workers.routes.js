import { Router } from 'express';
import { body, param } from 'express-validator';
import Worker, { WORKER_STATUSES } from '../models/Worker.js';
import { ATTENDANCE_STATUSES } from '../models/Attendance.js';
import { crudHandlers } from '../utils/crudFactory.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { markAttendance, listAttendance, workerAttendance } from '../controllers/workerController.js';

const router = Router();
const crud = crudHandlers({ model: Worker, populate: [{ path: 'user', select: 'name email role' }], searchFields: ['name', 'position', 'phone'], defaultSort: 'name' });

const idParam = [param('id').isMongoId().withMessage('Invalid worker id')];

export const workerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 120 }),
  body('position').optional().isString().isLength({ max: 120 }),
  body('phone').optional().isString().isLength({ max: 30 }),
  body('email').optional().isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('user').optional({ nullable: true }).isMongoId().withMessage('Invalid user id'),
  body('wagePerDay').isFloat({ min: 0 }).withMessage('Daily wage must be 0 or more'),
  body('hireDate').optional().isISO8601().withMessage('Hire date must be a valid date').toDate(),
  body('status').optional().isIn(WORKER_STATUSES).withMessage('Invalid status'),
  body('notes').optional().isString().isLength({ max: 2000 }),
];

const attendanceValidation = [
  body('date').isISO8601().withMessage('A valid date is required').toDate(),
  body('status').optional().isIn(ATTENDANCE_STATUSES).withMessage('Invalid attendance status'),
  body('hours').optional().isFloat({ min: 0, max: 24 }).withMessage('Hours must be between 0 and 24'),
  body('notes').optional().isString().isLength({ max: 500 }),
];

router.use(protect);

router.get('/', crud.list);
router.get('/attendance/all', listAttendance);
router.get('/:id', idParam, validate, crud.getOne);
router.get('/:id/attendance', idParam, validate, workerAttendance);
router.post('/', authorize('admin', 'manager'), workerValidation, validate, crud.create);
router.put('/:id', authorize('admin', 'manager'), idParam, workerValidation, validate, crud.update);
router.delete('/:id', authorize('admin', 'manager'), idParam, validate, crud.remove);
router.post('/:id/attendance', authorize('admin', 'manager'), idParam, attendanceValidation, validate, markAttendance);

export default router;
