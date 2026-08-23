const express = require('express');
const { param, query, validationResult } = require('express-validator');
const router = express.Router();

const subjectController = require('../controllers/subjectController');

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }
  next();
}

// GET /api/subjects — barcha fanlarni olish
router.get(
  '/',
  query('category').optional().isString(),
  query('search').optional().isString(),
  handleValidation,
  subjectController.getAllSubjects
);

// GET /api/subjects/:id — bitta fanni olish
router.get(
  '/:id',
  param('id').isInt().withMessage('Subject ID butun son bo\'lishi kerak'),
  handleValidation,
  subjectController.getSubjectById
);

// GET /api/subjects/:id/teachers — bu fan uchun o'qituvchilarni olish
router.get(
  '/:id/teachers',
  param('id').isInt(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  handleValidation,
  subjectController.getTeachersBySubject
);

module.exports = router;
