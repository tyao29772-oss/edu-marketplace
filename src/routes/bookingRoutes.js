const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const router = express.Router();

const bookingController = require('../controllers/bookingController');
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
// STUDENT ROUTES
// =====================================================================

// POST /api/bookings — dars bron qilish
router.post(
  '/',
  authenticate,
  authorize('student'),
  body('teacherId').isUUID().withMessage('Teacher ID talab qilinadi'),
  body('subjectId').optional().isInt(),
  body('scheduledAt').isISO8601().withMessage('scheduledAt ISO8601 formatida bo\'lishi kerak'),
  body('durationMin').optional().isInt({ min: 30, max: 240 }).withMessage('Dars davomiyligi 30-240 daqiqa orasida bo\'lishi kerak'),
  handleValidation,
  bookingController.createBooking
);

// GET /api/bookings/me — mening bronlarni ko'rish
router.get(
  '/me',
  authenticate,
  query('status').optional().isIn(['pending', 'confirmed', 'completed', 'cancelled', 'no_show']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  handleValidation,
  bookingController.getMyBookings
);

// GET /api/bookings/:id — bitta bronni ko'rish
router.get(
  '/:id',
  authenticate,
  param('id').isUUID().withMessage('Booking ID UUID formatida bo\'lishi kerak'),
  handleValidation,
  bookingController.getBookingById
);

// PATCH /api/bookings/:id/cancel — bronni bekor qilish (o'quvchi)
router.patch(
  '/:id/cancel',
  authenticate,
  authorize('student'),
  param('id').isUUID(),
  body('reason').optional().isString(),
  handleValidation,
  bookingController.cancelBooking
);

// POST /api/bookings/:id/review — sharh qo'shish (o'quvchi)
router.post(
  '/:id/review',
  authenticate,
  authorize('student'),
  param('id').isUUID(),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Reyting 1-5 orasida bo\'lishi kerak'),
  body('comment').optional().isString().trim().isLength({ max: 1000 }),
  handleValidation,
  bookingController.addReview
);

// GET /api/bookings/:id/review — bronning sharhini ko'rish
router.get(
  '/:id/review',
  param('id').isUUID(),
  handleValidation,
  bookingController.getBookingReview
);

// =====================================================================
// TEACHER ROUTES
// =====================================================================

// PATCH /api/bookings/:id/confirm — bronni tasdiqlash (o'qituvchi)
router.patch(
  '/:id/confirm',
  authenticate,
  authorize('teacher'),
  param('id').isUUID(),
  handleValidation,
  bookingController.confirmBooking
);

// PATCH /api/bookings/:id/complete — darsni tugallash (o'qituvchi)
router.patch(
  '/:id/complete',
  authenticate,
  authorize('teacher'),
  param('id').isUUID(),
  handleValidation,
  bookingController.completeBooking
);

// PATCH /api/bookings/:id/no-show — dars bo'lmay qoldi (o'qituvchi)
router.patch(
  '/:id/no-show',
  authenticate,
  authorize('teacher'),
  param('id').isUUID(),
  handleValidation,
  bookingController.markNoShow
);

module.exports = router;
