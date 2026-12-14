import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { cropProduction, fieldPerformance, laborCosts, profitLoss } from '../controllers/reportsController.js';

const router = Router();

router.use(protect);
router.get('/crop-production', cropProduction);
router.get('/field-performance', fieldPerformance);
router.get('/labor-costs', laborCosts);
router.get('/profit-loss', profitLoss);

export default router;
