const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const router = express.Router();

const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }
  next();
}

// Bu fayldagi BARCHA route'lar faqat admin uchun — global middleware
router.use(authenticate, authorize('admin'));

// ---------------------------------------------------------------------
// DASHBOARD
// ---------------------------------------------------------------------
router.get('/stats', adminController.getDashboardStats);

// ---------------------------------------------------------------------
// TEACHER VERIFICATION
// ---------------------------------------------------------------------
router.get(
  '/teachers/pending',
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  handleValidation,
  adminController.getPendingTeachers
);

router.patch(
  '/teachers/:id/verify',
  param('id').isUUID(),
  handleValidation,
  adminController.verifyTeacher
);

router.patch(
  '/teachers/:id/reject',
  param('id').isUUID(),
  body('reason').optional().isString().trim().isLength({ max: 500 }),
  handleValidation,
  adminController.rejectTeacher
);

// ---------------------------------------------------------------------
// USER MANAGEMENT
// ---------------------------------------------------------------------
router.get(
  '/users',
  query('role').optional().isIn(['student', 'teacher', 'admin']),
  query('status').optional().isIn(['active', 'blocked', 'pending_verification']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  handleValidation,
  adminController.getUsers
);

router.patch(
  '/users/:id/block',
  param('id').isUUID(),
  body('reason').optional().isString().trim().isLength({ max: 500 }),
  handleValidation,
  adminController.blockUser
);

router.patch(
  '/users/:id/unblock',
  param('id').isUUID(),
  handleValidation,
  adminController.unblockUser
);

// ---------------------------------------------------------------------
// SUBJECTS (katalog boshqaruvi)
// ---------------------------------------------------------------------
router.post(
  '/subjects',
  body('nameUz').trim().isLength({ min: 2, max: 100 }),
  body('slug').trim().matches(/^[a-z0-9-]+$/).withMessage('slug faqat kichik harf, raqam va - belgisidan iborat bo\'lishi kerak'),
  body('category').optional().isString(),
  body('nameRu').optional().isString(),
  handleValidation,
  adminController.createSubject
);

// ---------------------------------------------------------------------
// DISPUTES
// ---------------------------------------------------------------------
router.get(
  '/bookings/disputed',
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  handleValidation,
  adminController.getDisputedBookings
);

module.exports = router;
