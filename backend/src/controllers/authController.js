import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import catchAsync from '../utils/catchAsync.js';

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

export const register = catchAsync(async (req, res) => {
  const { name, email, password } = req.body;
  // Public sign-up always creates a low-privilege worker account.
  // Admins promote users afterwards via PATCH /api/auth/users/:id/role.
  const user = await User.create({ name, email, password, role: 'worker' });
  res.status(201).json({ success: true, data: { user: user.toJSON() } });
});

export const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !user.isActive || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }
  const token = signToken(user);
  res.json({ success: true, data: { token, user: user.toJSON() } });
});

export const me = catchAsync(async (req, res) => {
  res.json({ success: true, data: req.user });
});

export const listUsers = catchAsync(async (req, res) => {
  const users = await User.find().sort('name').lean();
  res.json({ success: true, count: users.length, data: users });
});

export const updateRole = catchAsync(async (req, res) => {
  const { role } = req.body;
  if (String(req.params.id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot change your own role.');
  }
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true, runValidators: true });
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, data: user });
});
