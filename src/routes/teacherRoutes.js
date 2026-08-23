const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const router = express.Router();

const teacherController = require('../controllers/teacherController');
const { authenticate, authorize } = require('../middleware/auth');

// Validatsiya middleware
function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }
  next();
}

// =====================================================================
// PUBLIC ROUTES
// =====================================================================

// GET /api/teachers/:id — o'qituvchi profili olish
router.get(
  '/:id',
  param('id').isUUID().withMessage('ID UUID formatida bo\'lishi kerak'),
  handleValidation,
  teacherController.getTeacherProfile
);

// GET /api/teachers/search — o'qituvchi qidirish
router.get(
  '/search',
  query('subjectId').optional().isInt().withMessage('Subject ID butun son bo\'lishi kerak'),
  query('minPrice').optional().isFloat({ min: 0 }).withMessage('minPrice musbat son bo\'lishi kerak'),
  query('maxPrice').optional().isFloat({ min: 0 }).withMessage('maxPrice musbat son bo\'lishi kerak'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page 1dan boshlanishi kerak'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit 1-100 orasida bo\'lishi kerak'),
  handleValidation,
  teacherController.searchTeachers
);

// =====================================================================
// AUTHENTICATED TEACHER ROUTES
// =====================================================================

// PUT /api/teachers/profile — o'z profilni yangilash
router.put(
  '/profile',
  authenticate,
  authorize('teacher'),
  body('experienceYears').optional().isInt({ min: 0 }).withMessage('Tajriba musbat raqam bo\'lishi kerak'),
  body('pricePerHour').optional().isFloat({ min: 1000 }).withMessage('Narx kamida 1000 UZS bo\'lishi kerak'),
  body('isOnline').optional().isBoolean().withMessage('isOnline boolean bo\'lishi kerak'),
  body('isOffline').optional().isBoolean().withMessage('isOffline boolean bo\'lishi kerak'),
  handleValidation,
  teacherController.updateTeacherProfile
);

// GET /api/teachers/subjects — mening fanlarni ko'rish
router.get(
  '/subjects',
  authenticate,
  authorize('teacher'),
  teacherController.getTeacherSubjects
);

// POST /api/teachers/subjects — fan qo'shish
router.post(
  '/subjects',
  authenticate,
  authorize('teacher'),
  body('subjectId').isInt({ min: 1 }).withMessage('Subject ID talab qilinadi'),
  handleValidation,
  teacherController.addTeacherSubject
);

// DELETE /api/teachers/subjects/:subjectId — fan o'chirish
router.delete(
  '/subjects/:subjectId',
  authenticate,
  authorize('teacher'),
  param('subjectId').isInt().withMessage('Subject ID butun son bo\'lishi kerak'),
  handleValidation,
  teacherController.removeTeacherSubject
);

// POST /api/teachers/availability — bo'sh vaqt qo'shish
router.post(
  '/availability',
  authenticate,
  authorize('teacher'),
  body('weekday').isInt({ min: 0, max: 6 }).withMessage('Weekday 0-6 orasida bo\'lishi kerak'),
  body('startTime').matches(/^\d{2}:\d{2}:\d{2}$/).withMessage('startTime HH:MM:SS formatida bo\'lishi kerak'),
  body('endTime').matches(/^\d{2}:\d{2}:\d{2}$/).withMessage('endTime HH:MM:SS formatida bo\'lishi kerak'),
  body('isRecurring').optional().isBoolean(),
  handleValidation,
  teacherController.addAvailability
);

// DELETE /api/teachers/availability/:id — bo'sh vaqtni o'chirish
router.delete(
  '/availability/:id',
  authenticate,
  authorize('teacher'),
  param('id').isUUID().withMessage('ID UUID formatida bo\'lishi kerak'),
  handleValidation,
  teacherController.removeAvailability
);

module.exports = router;
