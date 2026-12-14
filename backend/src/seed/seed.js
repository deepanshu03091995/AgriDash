import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { config } from '../config/env.js';
import logger from '../config/logger.js';
import User from '../models/User.js';
import Field from '../models/Field.js';
import Crop from '../models/Crop.js';
import Worker from '../models/Worker.js';
import Attendance from '../models/Attendance.js';
import Equipment from '../models/Equipment.js';
import Expense from '../models/Expense.js';
import Task from '../models/Task.js';

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);
const daysAhead = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);
const monthsAgo = (n, day = 10) => new Date(new Date().getFullYear(), new Date().getMonth() - n, day);

const run = async () => {
  await connectDB();
  logger.info('Seeding database...');

  await Promise.all([
    User.deleteMany({}),
    Field.deleteMany({}),
    Crop.deleteMany({}),
    Worker.deleteMany({}),
    Attendance.deleteMany({}),
    Equipment.deleteMany({}),
    Expense.deleteMany({}),
    Task.deleteMany({}),
  ]);

  // --- Users -------------------------------------------------------------
  const [admin, manager, workerUser] = await User.create([
    { name: 'Admin User', email: 'admin@agridash.test', password: 'Admin@1234', role: 'admin' },
    { name: 'Farm Manager', email: 'manager@agridash.test', password: 'Manager@1234', role: 'manager' },
    { name: 'Ravi Kumar', email: 'worker@agridash.test', password: 'Worker@1234', role: 'worker' },
  ]);

  // --- Fields ------------------------------------------------------------
  const [northField, riverField, hillField] = await Field.create([
    { name: 'North Field', location: 'Village Road, North Block', areaHectares: 4.5, soilType: 'Loamy', irrigationType: 'Drip', status: 'Active', createdBy: admin._id, notes: 'Main vegetable plot with drip lines.' },
    { name: 'River Bank Plot', location: 'Near the canal, East Block', areaHectares: 2.8, soilType: 'Alluvial', irrigationType: 'Flood', status: 'Active', createdBy: admin._id, notes: 'Good for paddy and wheat.' },
    { name: 'Hill Terrace', location: 'Upper hill, West Block', areaHectares: 1.6, soilType: 'Sandy', irrigationType: 'Sprinkler', status: 'Preparing', createdBy: admin._id, notes: 'Being prepared for the next season.' },
  ]);

  // --- Workers -----------------------------------------------------------
  const [ravi, sunita, mohan, anita] = await Worker.create([
    { name: 'Ravi Kumar', position: 'Field Supervisor', phone: '+91 98100 11111', wagePerDay: 650, hireDate: daysAgo(400), status: 'Active', user: workerUser._id },
    { name: 'Sunita Devi', position: 'Harvest Worker', phone: '+91 98100 22222', wagePerDay: 450, hireDate: daysAgo(250), status: 'Active' },
    { name: 'Mohan Singh', position: 'Tractor Operator', phone: '+91 98100 33333', wagePerDay: 700, hireDate: daysAgo(600), status: 'Active' },
    { name: 'Anita Sharma', position: 'Packing & Sorting', phone: '+91 98100 44444', wagePerDay: 400, hireDate: daysAgo(120), status: 'On Leave' },
  ]);

  // --- Attendance (last 7 days) ------------------------------------------
  const attendance = [];
  for (let d = 6; d >= 0; d--) {
    const date = daysAgo(d);
    date.setHours(0, 0, 0, 0);
    attendance.push({ worker: ravi._id, date, status: 'Present', hours: 8 });
    attendance.push({ worker: sunita._id, date, status: d === 2 ? 'Half-day' : 'Present', hours: d === 2 ? 4 : 8 });
    attendance.push({ worker: mohan._id, date, status: d === 4 ? 'Absent' : 'Present', hours: d === 4 ? 0 : 8 });
  }
  await Attendance.insertMany(attendance);

  // --- Crops -------------------------------------------------------------
  const [tomato, rice, wheat, potato] = await Crop.create([
    { name: 'Tomato', variety: 'Arka Rakshak', field: northField._id, plantingDate: daysAgo(75), expectedHarvestDate: daysAhead(15), growthStage: 'Fruiting', status: 'Growing', areaPlantedHectares: 2.0, expectedYieldKg: 8000, salePricePerKg: 24, createdBy: manager._id, notes: 'Weekly pest scouting.' },
    { name: 'Basmati Rice', variety: 'Pusa 1121', field: riverField._id, plantingDate: daysAgo(60), expectedHarvestDate: daysAhead(45), growthStage: 'Flowering', status: 'Growing', areaPlantedHectares: 2.8, expectedYieldKg: 5600, salePricePerKg: 85, createdBy: manager._id },
    { name: 'Wheat', variety: 'HD-2967', field: riverField._id, plantingDate: daysAgo(20), expectedHarvestDate: daysAhead(100), growthStage: 'Vegetative', status: 'Growing', areaPlantedHectares: 1.5, expectedYieldKg: 4500, salePricePerKg: 28, createdBy: manager._id },
    { name: 'Potato', variety: 'Kufri Sindhuri', field: northField._id, plantingDate: daysAgo(110), expectedHarvestDate: daysAgo(10), actualHarvestDate: daysAgo(8), growthStage: 'Harvested', status: 'Harvested', areaPlantedHectares: 1.2, expectedYieldKg: 9000, actualYieldKg: 9450, salePricePerKg: 18, createdBy: manager._id },
  ]);

  // --- Equipment ---------------------------------------------------------
  await Equipment.create([
    { name: 'John Deere 5050D', type: 'Tractor', serialNumber: 'JD-5050-2021', purchaseDate: daysAgo(900), status: 'Available', lastMaintenanceDate: daysAgo(30), nextMaintenanceDate: daysAhead(60), fuelUsedLiters: 320, createdBy: admin._id },
    { name: 'Mahindra Harvester', type: 'Harvester', serialNumber: 'MH-88-2020', purchaseDate: daysAgo(1200), status: 'In Use', lastMaintenanceDate: daysAgo(12), nextMaintenanceDate: daysAgo(3), fuelUsedLiters: 180, createdBy: admin._id, notes: 'Maintenance overdue — check blades.' },
    { name: 'Boom Sprayer 400L', type: 'Sprayer', purchaseDate: daysAgo(500), status: 'Available', nextMaintenanceDate: daysAhead(20), fuelUsedLiters: 45, createdBy: admin._id },
    { name: 'Diesel Pump Set', type: 'Irrigation Pump', purchaseDate: daysAgo(700), status: 'Under Maintenance', nextMaintenanceDate: daysAhead(5), fuelUsedLiters: 260, createdBy: admin._id },
  ]);

  // --- Expenses (spread over the last 6 months) --------------------------
  const expenses = [];
  const push = (category, amount, date, description, field = null, crop = null) =>
    expenses.push({ category, amount, date, description, field, crop, recordedBy: manager._id });

  push('Seeds', 4200, monthsAgo(5, 3), 'Tomato + potato seeds', northField, tomato);
  push('Fertilizer', 9800, monthsAgo(4, 12), 'NPK 19:19:19, 4 bags', riverField, rice);
  push('Pesticide', 3100, monthsAgo(3, 8), 'Neem oil + fungicide spray', northField, tomato);
  push('Labor', 12500, monthsAgo(3, 28), 'Sowing labor wages (5 workers x 5 days approx)', null, null);
  push('Fuel', 5600, monthsAgo(2, 15), 'Diesel for tractor and pump', null, null);
  push('Irrigation', 2200, monthsAgo(2, 20), 'Canal water charges + pump electricity', riverField, rice);
  push('Equipment', 7500, monthsAgo(1, 6), 'Harvester blade replacement', null, null);
  push('Seeds', 3600, monthsAgo(1, 18), 'Wheat seed HD-2967', riverField, wheat);
  push('Labor', 18900, monthsAgo(0, 27), 'Harvest wages — potato crop', northField, potato);
  push('Transport', 2400, daysAgo(8), 'Potato transport to mandi', null, potato);
  push('Fertilizer', 6400, daysAgo(5), 'Urea top dressing', northField, tomato);
  push('Pesticide', 1800, daysAgo(2), 'Insecticide spray for tomato', northField, tomato);
  await Expense.insertMany(expenses);

  // --- Tasks -------------------------------------------------------------
  await Task.create([
    { title: 'Irrigate tomato plot (drip)', type: 'Irrigation', field: northField._id, crop: tomato._id, assignedTo: ravi._id, dueDate: daysAhead(1), status: 'Pending', priority: 'High', createdBy: manager._id },
    { title: 'Fertilizer top dressing — wheat', type: 'Fertilization', field: riverField._id, crop: wheat._id, assignedTo: mohan._id, dueDate: daysAhead(3), status: 'Pending', priority: 'Medium', createdBy: manager._id },
    { title: 'Pest scouting on tomato', type: 'Pest Control', field: northField._id, crop: tomato._id, assignedTo: sunita._id, dueDate: daysAhead(2), status: 'In Progress', priority: 'Urgent', createdBy: manager._id },
    { title: 'Harvest tomato (first picking)', type: 'Harvesting', field: northField._id, crop: tomato._id, assignedTo: sunita._id, dueDate: daysAhead(15), status: 'Pending', priority: 'High', createdBy: manager._id },
    { title: 'Tractor service', type: 'Maintenance', assignedTo: mohan._id, dueDate: daysAhead(6), status: 'Pending', priority: 'Medium', createdBy: admin._id },
    { title: 'Prepare hill terrace for sowing', type: 'Planting', field: hillField._id, dueDate: daysAhead(10), status: 'Pending', priority: 'Low', createdBy: manager._id },
    { title: 'Flood irrigate river plot', type: 'Irrigation', field: riverField._id, crop: rice._id, assignedTo: ravi._id, dueDate: daysAgo(1), status: 'Completed', priority: 'Medium', completedAt: daysAgo(1), createdBy: manager._id },
  ]);

  logger.info('Seed complete.');
  logger.info('Demo accounts:');
  logger.info('  admin@agridash.test   / Admin@1234   (admin)');
  logger.info('  manager@agridash.test / Manager@1234 (manager)');
  logger.info('  worker@agridash.test  / Worker@1234  (worker, linked to Ravi Kumar)');

  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  logger.error('Seed failed', err);
  process.exit(1);
});
