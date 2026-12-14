import { Router } from 'express';
import { body, param } from 'express-validator';
import Field, { SOIL_TYPES, IRRIGATION_TYPES, FIELD_STATUSES } from '../models/Field.js';
import { crudHandlers } from '../utils/crudFactory.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
const crud = crudHandlers({ model: Field, searchFields: ['name', 'location', 'soilType', 'irrigationType'] });

const idParam = [param('id').isMongoId().withMessage('Invalid field id')];

export const fieldValidation = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 120 }),
  body('location').trim().notEmpty().withMessage('Location is required').isLength({ max: 200 }),
  body('areaHectares').isFloat({ min: 0.01 }).withMessage('Area must be a number greater than 0'),
  body('soilType').optional().isIn(SOIL_TYPES).withMessage('Invalid soil type'),
  body('irrigationType').optional().isIn(IRRIGATION_TYPES).withMessage('Invalid irrigation type'),
  body('status').optional().isIn(FIELD_STATUSES).withMessage('Invalid status'),
  body('notes').optional().isString().isLength({ max: 2000 }),
];

router.use(protect);

router.get('/', crud.list);
router.get('/:id', idParam, validate, crud.getOne);
router.post('/', authorize('admin', 'manager'), fieldValidation, validate, crud.create);
router.put('/:id', authorize('admin', 'manager'), idParam, fieldValidation, validate, crud.update);
router.delete('/:id', authorize('admin', 'manager'), idParam, validate, crud.remove);

export default router;
