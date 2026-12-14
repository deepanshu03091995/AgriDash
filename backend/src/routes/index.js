import { Router } from 'express';
import fieldRoutes from './fields.routes.js';
import cropRoutes from './crops.routes.js';

const router = Router();

router.use('/fields', fieldRoutes);
router.use('/crops', cropRoutes);

export default router;
