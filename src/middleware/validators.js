const { body, validationResult } = require('express-validator');

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }
  next();
}

const registerRules = [
  body('fullName').trim().isLength({ min: 3, max: 150 }).withMessage('Ism kamida 3 belgidan iborat bo\'lishi kerak'),
  body('phone').trim().matches(/^\+998\d{9}$/).withMessage('Telefon raqam +998XXXXXXXXX formatida bo\'lishi kerak'),
  body('email').optional({ checkFalsy: true }).isEmail().withMessage('Email formati noto\'g\'ri'),
  body('password').isLength({ min: 8 }).withMessage('Parol kamida 8 belgidan iborat bo\'lishi kerak'),
  body('role').optional().isIn(['student', 'teacher']).withMessage('Rol student yoki teacher bo\'lishi kerak'),
  handleValidation,
];

const loginRules = [
  body('phone').trim().matches(/^\+998\d{9}$/).withMessage('Telefon raqam +998XXXXXXXXX formatida bo\'lishi kerak'),
  body('password').notEmpty().withMessage('Parol talab qilinadi'),
  handleValidation,
];

module.exports = { registerRules, loginRules };
