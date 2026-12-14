import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError.js';

/** Runs after express-validator chains and converts errors into a 422 ApiError. */
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(
      new ApiError(
        422,
        'Validation failed. Please check the highlighted fields.',
        errors.array().map((e) => ({ field: e.path, message: e.msg })),
      ),
    );
  }
  next();
};
