const { validationResult } = require('express-validator');
const ErrorResponse = require('../utils/errorResponse');

exports.validate = (validations) => {
  return async (req, res, next) => {
    await Promise.all(validations.map(validation => validation.run(req)));

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    const extractedErrors = [];
    errors.array().map(err => extractedErrors.push({ [err.param]: err.msg }));

    return next(
      new ErrorResponse('Validation errors', 422, {
        errors: extractedErrors
      })
    );
  };
};

// Common validation rules
exports.rules = {
  register: [
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
  ],
  task: [
    body('title').notEmpty().withMessage('Title is required'),
    body('column').isMongoId().withMessage('Valid column ID is required'),
    body('board').isMongoId().withMessage('Valid board ID is required')
  ]
};