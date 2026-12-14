import catchAsync from '../utils/catchAsync.js';
import { cropProductionReport, fieldPerformanceReport, laborCostReport, profitLossReport } from '../services/reportsService.js';

const range = (req) => ({ from: req.query.from, to: req.query.to });

export const cropProduction = catchAsync(async (req, res) => {
  res.json({ success: true, data: await cropProductionReport() });
});

export const fieldPerformance = catchAsync(async (req, res) => {
  res.json({ success: true, data: await fieldPerformanceReport() });
});

export const laborCosts = catchAsync(async (req, res) => {
  res.json({ success: true, data: await laborCostReport(range(req)) });
});

export const profitLoss = catchAsync(async (req, res) => {
  res.json({ success: true, data: await profitLossReport(range(req)) });
});
