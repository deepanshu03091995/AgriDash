import { Router } from 'express';
import fieldRoutes from './fields.routes.js';
import cropRoutes from './crops.routes.js';
import workerRoutes from './workers.routes.js';
import equipmentRoutes from './equipment.routes.js';
import expenseRoutes from './expenses.routes.js';
import taskRoutes from './tasks.routes.js';

const router = Router();

router.use('/fields', fieldRoutes);
router.use('/crops', cropRoutes);
router.use('/workers', workerRoutes);
router.use('/equipment', equipmentRoutes);
router.use('/expenses', expenseRoutes);
router.use('/tasks', taskRoutes);

export default router;
