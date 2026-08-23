const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();

const paymentController = require('../controllers/paymentController');
const { authenticate, authorize } = require('../middleware/auth');

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }
  next();
}

// =====================================================================
// PAYMENT INITIATION (frontend shu orqali checkout url oladi)
// =====================================================================

// POST /api/payments/initiate — Click/Payme checkout url generatsiya qilish
router.post(
  '/initiate',
  authenticate,
  authorize('student'),
  body('bookingId').isUUID().withMessage('bookingId UUID formatida bo\'lishi kerak'),
  body('provider').isIn(['click', 'payme']).withMessage('provider "click" yoki "payme" bo\'lishi kerak'),
  handleValidation,
  paymentController.initiatePayment
);

// =====================================================================
// CLICK TO'LOV API
// =====================================================================

// POST /api/payments/click/prepare — Click tayyorlash (Click server -> biz)
router.post('/click/prepare', paymentController.clickPrepare);

// POST /api/payments/click/complete — Click tugallash (Click server -> biz)
router.post('/click/complete', paymentController.clickComplete);

// =====================================================================
// PAYME TO'LOV API
// =====================================================================

// POST /api/payments/payme/invoke — Payme JSON-RPC (Payme server -> biz)
router.post('/payme/invoke', paymentController.paymeInvoke);

// =====================================================================
// PUBLIC ENDPOINTS
// =====================================================================

// GET /api/payments/:bookingId — to'lovning statusini tekshir
router.get('/:bookingId', paymentController.getPaymentStatus);

module.exports = router;
