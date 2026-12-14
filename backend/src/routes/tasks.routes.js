import { Router } from 'express';
import { body, param } from 'express-validator';
import Task, { TASK_TYPES, TASK_STATUSES, PRIORITIES } from '../models/Task.js';
import { crudHandlers } from '../utils/crudFactory.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateStatus } from '../controllers/taskController.js';

const router = Router();
const crud = crudHandlers({
  model: Task,
  populate: [
    { path: 'field', select: 'name location' },
    { path: 'crop', select: 'name variety' },
    { path: 'assignedTo', select: 'name position' },
  ],
  searchFields: ['title', 'description'],
  defaultSort: 'dueDate',
});

const idParam = [param('id').isMongoId().withMessage('Invalid task id')];

export const taskValidation = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('description').optional().isString().isLength({ max: 2000 }),
  body('type').isIn(TASK_TYPES).withMessage('Invalid task type'),
  body('field').optional({ nullable: true }).isMongoId().withMessage('Invalid field id'),
  body('crop').optional({ nullable: true }).isMongoId().withMessage('Invalid crop id'),
  body('assignedTo').optional({ nullable: true }).isMongoId().withMessage('Invalid worker id'),
  body('dueDate').isISO8601().withMessage('Due date must be a valid date').toDate(),
  body('status').optional().isIn(TASK_STATUSES).withMessage('Invalid status'),
  body('priority').optional().isIn(PRIORITIES).withMessage('Invalid priority'),
  body('notes').optional().isString().isLength({ max: 2000 }),
];

router.use(protect);

router.get('/', crud.list);
router.get('/:id', idParam, validate, crud.getOne);
router.post('/', authorize('admin', 'manager'), taskValidation, validate, crud.create);
router.put('/:id', authorize('admin', 'manager'), idParam, taskValidation, validate, crud.update);
router.delete('/:id', authorize('admin', 'manager'), idParam, validate, crud.remove);

// Any signed-in user can update status; workers are restricted to their own tasks (see controller)
router.patch('/:id/status', idParam, [body('status').isIn(TASK_STATUSES).withMessage('Invalid status')], validate, updateStatus);

export default router;
