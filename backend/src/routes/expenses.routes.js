import { Router } from 'express';
import { body, param } from 'express-validator';
import Expense, { EXPENSE_CATEGORIES } from '../models/Expense.js';
import { crudHandlers } from '../utils/crudFactory.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { summary } from '../controllers/expenseController.js';

const router = Router();
const crud = crudHandlers({
  model: Expense,
  populate: [
    { path: 'field', select: 'name location' },
    { path: 'crop', select: 'name variety' },
    { path: 'recordedBy', select: 'name' },
  ],
  searchFields: ['description', 'category'],
  defaultSort: '-date',
});

const idParam = [param('id').isMongoId().withMessage('Invalid expense id')];

export const expenseValidation = [
  body('category').isIn(EXPENSE_CATEGORIES).withMessage('Invalid category'),
  body('amount').isFloat({ min: 0 }).withMessage('Amount must be 0 or more'),
  body('date').optional().isISO8601().withMessage('Date must be a valid date').toDate(),
  body('description').trim().notEmpty().withMessage('Description is required').isLength({ max: 500 }),
  body('field').optional({ nullable: true }).isMongoId().withMessage('Invalid field id'),
  body('crop').optional({ nullable: true }).isMongoId().withMessage('Invalid crop id'),
];

router.use(protect);

router.get('/', crud.list);
router.get('/summary', summary);
router.get('/:id', idParam, validate, crud.getOne);
router.post('/', authorize('admin', 'manager'), expenseValidation, validate, crud.create);
router.put('/:id', authorize('admin', 'manager'), idParam, expenseValidation, validate, crud.update);
router.delete('/:id', authorize('admin', 'manager'), idParam, validate, crud.remove);

export default router;
