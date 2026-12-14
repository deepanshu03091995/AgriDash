import catchAsync from '../utils/catchAsync.js';
import { getOverview } from '../services/dashboardService.js';

export const overview = catchAsync(async (req, res) => {
  res.json({ success: true, data: await getOverview() });
});
