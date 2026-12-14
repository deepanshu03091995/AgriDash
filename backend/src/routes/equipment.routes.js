import { Router } from 'express';
import { body, param } from 'express-validator';
import Equipment, { EQUIPMENT_TYPES, EQUIPMENT_STATUSES } from '../models/Equipment.js';
import { crudHandlers } from '../utils/crudFactory.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
const crud = crudHandlers({ model: Equipment, searchFields: ['name', 'type', 'serialNumber'], defaultSort: 'name' });

const idParam = [param('id').isMongoId().withMessage('Invalid equipment id')];

export const equipmentValidation = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 120 }),
  body('type').isIn(EQUIPMENT_TYPES).withMessage('Invalid equipment type'),
  body('serialNumber').optional().isString().isLength({ max: 100 }),
  body('purchaseDate').optional({ nullable: true }).isISO8601().withMessage('Purchase date must be a valid date').toDate(),
  body('status').optional().isIn(EQUIPMENT_STATUSES).withMessage('Invalid status'),
  body('lastMaintenanceDate').optional({ nullable: true }).isISO8601().withMessage('Invalid date').toDate(),
  body('nextMaintenanceDate').optional({ nullable: true }).isISO8601().withMessage('Invalid date').toDate(),
  body('fuelUsedLiters').optional().isFloat({ min: 0 }).withMessage('Fuel must be 0 or more'),
  body('notes').optional().isString().isLength({ max: 2000 }),
];

router.use(protect);

router.get('/', crud.list);
router.get('/:id', idParam, validate, crud.getOne);
router.post('/', authorize('admin', 'manager'), equipmentValidation, validate, crud.create);
router.put('/:id', authorize('admin', 'manager'), idParam, equipmentValidation, validate, crud.update);
router.delete('/:id', authorize('admin', 'manager'), idParam, validate, crud.remove);

export default router;
