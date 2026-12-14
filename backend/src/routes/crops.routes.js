import { Router } from 'express';
import { body, param } from 'express-validator';
import Crop, { GROWTH_STAGES, CROP_STATUSES } from '../models/Crop.js';
import { crudHandlers } from '../utils/crudFactory.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
const crud = crudHandlers({
  model: Crop,
  populate: [{ path: 'field', select: 'name location areaHectares' }],
  searchFields: ['name', 'variety'],
  defaultSort: '-plantingDate',
});

const idParam = [param('id').isMongoId().withMessage('Invalid crop id')];

export const cropValidation = [
  body('name').trim().notEmpty().withMessage('Crop name is required').isLength({ max: 120 }),
  body('variety').optional().isString().isLength({ max: 120 }),
  body('field').isMongoId().withMessage('A valid field is required'),
  body('plantingDate').isISO8601().withMessage('Planting date must be a valid date').toDate(),
  body('expectedHarvestDate').isISO8601().withMessage('Expected harvest date must be a valid date').toDate(),
  body('actualHarvestDate').optional({ nullable: true }).isISO8601().withMessage('Actual harvest date must be a valid date').toDate(),
  body('growthStage').optional().isIn(GROWTH_STAGES).withMessage('Invalid growth stage'),
  body('status').optional().isIn(CROP_STATUSES).withMessage('Invalid status'),
  body('areaPlantedHectares').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('Area must be 0 or more'),
  body('expectedYieldKg').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('Expected yield must be 0 or more'),
  body('actualYieldKg').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('Actual yield must be 0 or more'),
  body('salePricePerKg').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('Sale price must be 0 or more'),
  body('notes').optional().isString().isLength({ max: 2000 }),
];

router.use(protect);

router.get('/', crud.list);
router.get('/:id', idParam, validate, crud.getOne);
router.post('/', authorize('admin', 'manager'), cropValidation, validate, crud.create);
router.put('/:id', authorize('admin', 'manager'), idParam, cropValidation, validate, crud.update);
router.delete('/:id', authorize('admin', 'manager'), idParam, validate, crud.remove);

export default router;
