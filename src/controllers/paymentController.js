const crypto = require('crypto');
const pool = require('../config/db');

// CLICK API MERCHANT_KEY va MERCHANT_USER_ID .env'dan olish
const CLICK_MERCHANT_KEY = process.env.CLICK_MERCHANT_KEY;
const CLICK_MERCHANT_USER_ID = process.env.CLICK_MERCHANT_USER_ID || '17808';
const CLICK_SERVICE_ID = process.env.CLICK_SERVICE_ID;
const CLICK_RETURN_URL = process.env.CLICK_RETURN_URL || 'https://example.com/payment/success';

// PAYME API — API kalitlari
const PAYME_API_KEY = process.env.PAYME_API_KEY;
const PAYME_MERCHANT_ID = process.env.PAYME_MERCHANT_ID;
const PAYME_CHECKOUT_URL = process.env.PAYME_CHECKOUT_URL || 'https://checkout.paycom.uz';

// =====================================================================
// 0. POST /api/payments/initiate — To'lov havolasini generatsiya qilish
//    (Frontend shu javobdagi url'ga foydalanuvchini yo'naltiradi)
// =====================================================================
async function initiatePayment(req, res) {
  const userId = req.user.id;
  const { bookingId, provider } = req.body;

  try {
    if (!['click', 'payme'].includes(provider)) {
      return res.status(400).json({ error: 'provider "click" yoki "payme" bo\'lishi kerak' });
    }

    // Bron mavjudligini va foydalanuvchiga tegishliligini tekshir
    const booking = await pool.query(
      `SELECT id, student_id, status, price_amount FROM bookings WHERE id = $1`,
      [bookingId]
    );

    if (booking.rows.length === 0) {
      return res.status(404).json({ error: 'Bron topilmadi' });
    }

    const b = booking.rows[0];

    if (b.student_id !== userId) {
      return res.status(403).json({ error: 'Bu bron sizga tegishli emas' });
    }

    if (b.status !== 'pending') {
      return res.status(400).json({ error: 'Faqat "pending" holatdagi bron uchun to\'lov qilish mumkin' });
    }

    // Click va Payme summani tiyin (eng kichik birlik) da kutadi
    const amountInTiyin = Math.round(Number(b.price_amount) * 100);

    let paymentUrl;

    if (provider === 'click') {
      paymentUrl = buildClickUrl({
        bookingId: b.id,
        amount: b.price_amount, // Click so'm'da qabul qiladi
      });
    } else {
      paymentUrl = buildPaymeUrl({
        bookingId: b.id,
        amountInTiyin,
      });
    }

    return res.json({ paymentUrl, provider, bookingId: b.id, amount: b.price_amount });
  } catch (err) {
    console.error('initiatePayment error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// Click checkout URL yasash
// Format: https://my.click.uz/services/pay?service_id=X&merchant_id=X&amount=X&transaction_param=X&return_url=X
function buildClickUrl({ bookingId, amount }) {
  const params = new URLSearchParams({
    service_id: CLICK_SERVICE_ID,
    merchant_id: CLICK_MERCHANT_USER_ID,
    amount: amount.toString(),
    transaction_param: bookingId, // bizning merchant_trans_id — booking.id bilan bir xil
    return_url: CLICK_RETURN_URL,
  });
  return `https://my.click.uz/services/pay?${params.toString()}`;
}

// Payme checkout URL yasash
// Format: https://checkout.paycom.uz/base64(m=MERCHANT_ID;ac.booking_id=X;a=AMOUNT)
function buildPaymeUrl({ bookingId, amountInTiyin }) {
  const raw = `m=${PAYME_MERCHANT_ID};ac.booking_id=${bookingId};a=${amountInTiyin};c=${CLICK_RETURN_URL}`;
  const encoded = Buffer.from(raw).toString('base64');
  return `${PAYME_CHECKOUT_URL}/${encoded}`;
}

// =====================================================================
// 1. POST /api/payments/click/prepare — Click to'loviga tayyorlash
// =====================================================================
async function clickPrepare(req, res) {
  const {
    click_trans_id,
    click_payme_id,
    merchant_trans_id,
    amount,
    action,
    sign_string,
  } = req.body;

  try {
    // Imzoni tekshir
    const expectedSignString = `${click_trans_id}${CLICK_MERCHANT_USER_ID}${merchant_trans_id}${amount}${action}${CLICK_MERCHANT_KEY}`;
    const expectedSign = crypto
      .createHash('md5')
      .update(expectedSignString)
      .digest('hex');

    if (sign_string !== expectedSign) {
      return res.json({ error: -1, error_note: 'Imzo noto\'g\'ri' });
    }

    // Booking'ni tekshir
    const booking = await pool.query(
      'SELECT id, price_amount, status FROM bookings WHERE id = $1',
      [merchant_trans_id]
    );

    if (booking.rows.length === 0) {
      return res.json({ error: -3, error_note: 'Bron topilmadi' });
    }

    if (booking.rows[0].status !== 'pending') {
      return res.json({ error: -4, error_note: 'Bron to\'langan yoki bekor qilingan' });
    }

    // Narx to'g\'rig\'ini tekshir
    const expectedAmount = Math.round(booking.rows[0].price_amount * 100); // cent'da
    if (amount !== expectedAmount) {
      return res.json({ error: -5, error_note: 'Narx noto\'g\'ri' });
    }

    // Payment'ni bazaga saqlash (pending)
    await pool.query(
      `INSERT INTO payments (booking_id, provider, provider_tx_id, amount, status)
       VALUES ($1, 'click', $2, $3, 'pending')`,
      [merchant_trans_id, click_trans_id, amount / 100]
    );

    return res.json({ click_trans_id, merchant_trans_id, error: 0 });
  } catch (err) {
    console.error('clickPrepare error:', err);
    return res.json({ error: -9, error_note: 'Server xatoligi' });
  }
}

// =====================================================================
// 2. POST /api/payments/click/complete — Click to'lov tasdiqlanish
// =====================================================================
async function clickComplete(req, res) {
  const {
    click_trans_id,
    click_payme_id,
    merchant_trans_id,
    amount,
    sign_string,
  } = req.body;

  try {
    // Imzoni tekshir
    const expectedSignString = `${click_trans_id}${CLICK_MERCHANT_USER_ID}${merchant_trans_id}${amount}2${CLICK_MERCHANT_KEY}`;
    const expectedSign = crypto
      .createHash('md5')
      .update(expectedSignString)
      .digest('hex');

    if (sign_string !== expectedSign) {
      return res.json({ error: -1, error_note: 'Imzo noto\'g\'ri' });
    }

    // Payment'ni yangilash
    const payment = await pool.query(
      `UPDATE payments
       SET status = 'paid', paid_at = now()
       WHERE provider_tx_id = $1 AND booking_id = $2
       RETURNING booking_id`,
      [click_trans_id, merchant_trans_id]
    );

    if (payment.rows.length === 0) {
      return res.json({ error: -3, error_note: 'To\'lov topilmadi' });
    }

    // Booking'ni confirmed holatiga o'zgartir
    await pool.query(
      'UPDATE bookings SET status = \'confirmed\' WHERE id = $1',
      [merchant_trans_id]
    );

    return res.json({ click_trans_id, merchant_trans_id, error: 0 });
  } catch (err) {
    console.error('clickComplete error:', err);
    return res.json({ error: -9, error_note: 'Server xatoligi' });
  }
}

// =====================================================================
// 3. POST /api/payments/payme/invoke — Payme JSON-RPC API
// =====================================================================
async function paymeInvoke(req, res) {
  const { method, params, id } = req.body;

  try {
    // Authentication tekshiri
    const auth = req.headers.authorization || '';
    const [scheme, credentials] = auth.split(' ');
    if (scheme !== 'Basic' || !credentials) {
      return res.json({
        jsonrpc: '2.0',
        error: {
          code: -32504,
          message: 'Authentication failed',
        },
        id,
      });
    }

    const decoded = Buffer.from(credentials, 'base64').toString();
    const [username] = decoded.split(':');
    if (username !== PAYME_API_KEY) {
      return res.json({
        jsonrpc: '2.0',
        error: {
          code: -32504,
          message: 'Authentication failed',
        },
        id,
      });
    }

    // Metod aniqlash
    if (method === 'CheckPerformTransaction') {
      return handlePaymeCheckPerform(params, id, res);
    } else if (method === 'CreateTransaction') {
      return handlePaymeCreateTransaction(params, id, res);
    } else if (method === 'PerformTransaction') {
      return handlePaymePerformTransaction(params, id, res);
    } else if (method === 'CancelTransaction') {
      return handlePaymeCancelTransaction(params, id, res);
    } else if (method === 'CheckTransactionStatus') {
      return handlePaymeCheckStatus(params, id, res);
    } else {
      return res.json({
        jsonrpc: '2.0',
        error: {
          code: -32601,
          message: 'Method not found',
        },
        id,
      });
    }
  } catch (err) {
    console.error('paymeInvoke error:', err);
    return res.json({
      jsonrpc: '2.0',
      error: {
        code: -32600,
        message: 'Invalid request',
      },
      id,
    });
  }
}

async function handlePaymeCheckPerform(params, id, res) {
  const { account, amount } = params;
  const bookingId = account?.booking_id;

  try {
    const booking = await pool.query(
      'SELECT id, price_amount FROM bookings WHERE id = $1 AND status = \'pending\'',
      [bookingId]
    );

    if (booking.rows.length === 0) {
      return res.json({
        jsonrpc: '2.0',
        error: {
          code: -31001,
          message: 'Bron topilmadi yoki allaqachon to\'langan',
        },
        id,
      });
    }

    const expectedAmount = Math.round(booking.rows[0].price_amount * 100);
    if (amount !== expectedAmount) {
      return res.json({
        jsonrpc: '2.0',
        error: {
          code: -31001,
          message: 'Narx noto\'g\'ri',
        },
        id,
      });
    }

    return res.json({
      jsonrpc: '2.0',
      result: {
        allow: true,
      },
      id,
    });
  } catch (err) {
    console.error('handlePaymeCheckPerform error:', err);
    return res.json({
      jsonrpc: '2.0',
      error: {
        code: -32600,
        message: 'Server error',
      },
      id,
    });
  }
}

async function handlePaymeCreateTransaction(params, id, res) {
  const { account, amount, time } = params;
  const bookingId = account?.booking_id;

  try {
    // Payme transaction ID yaratish (o'z ID'ni qabul qilish uchun)
    const paymeTransId = crypto.randomBytes(16).toString('hex');

    const result = await pool.query(
      `INSERT INTO payments (booking_id, provider, provider_tx_id, amount, status)
       VALUES ($1, 'payme', $2, $3, 'pending')
       RETURNING id`,
      [bookingId, paymeTransId, amount / 100]
    );

    return res.json({
      jsonrpc: '2.0',
      result: {
        transaction: paymeTransId,
        state: 1, // CREATED
        create_time: time,
      },
      id,
    });
  } catch (err) {
    console.error('handlePaymeCreateTransaction error:', err);
    return res.json({
      jsonrpc: '2.0',
      error: {
        code: -32600,
        message: 'Server error',
      },
      id,
    });
  }
}

async function handlePaymePerformTransaction(params, id, res) {
  const { transaction } = params;

  try {
    // Idempotency: agar tranzaksiya allaqachon 'paid' bo'lsa, xuddi shu natijani qaytar
    const existing = await pool.query(
      `SELECT booking_id, status, paid_at FROM payments WHERE provider_tx_id = $1`,
      [transaction]
    );

    if (existing.rows.length === 0) {
      return res.json({
        jsonrpc: '2.0',
        error: { code: -31003, message: 'Transaction topilmadi' },
        id,
      });
    }

    if (existing.rows[0].status === 'paid') {
      return res.json({
        jsonrpc: '2.0',
        result: {
          transaction,
          state: 2,
          perform_time: new Date(existing.rows[0].paid_at).getTime(),
        },
        id,
      });
    }

    const payment = await pool.query(
      `UPDATE payments
       SET status = 'paid', paid_at = now()
       WHERE provider_tx_id = $1 AND status = 'pending'
       RETURNING booking_id`,
      [transaction]
    );

    if (payment.rows.length === 0) {
      return res.json({
        jsonrpc: '2.0',
        error: {
          code: -31008,
          message: 'Transaction holati noto\'g\'ri (pending emas)',
        },
        id,
      });
    }

    // Booking'ni confirmed qilish
    await pool.query(
      'UPDATE bookings SET status = \'confirmed\' WHERE id = $1',
      [payment.rows[0].booking_id]
    );

    return res.json({
      jsonrpc: '2.0',
      result: {
        transaction,
        state: 2, // CONFIRMED
        perform_time: Date.now(),
      },
      id,
    });
  } catch (err) {
    console.error('handlePaymePerformTransaction error:', err);
    return res.json({
      jsonrpc: '2.0',
      error: {
        code: -32600,
        message: 'Server error',
      },
      id,
    });
  }
}

async function handlePaymeCancelTransaction(params, id, res) {
  const { transaction } = params;

  try {
    const payment = await pool.query(
      `UPDATE payments
       SET status = 'refunded'
       WHERE provider_tx_id = $1 AND status = 'paid'
       RETURNING booking_id`,
      [transaction]
    );

    if (payment.rows.length === 0) {
      return res.json({
        jsonrpc: '2.0',
        error: {
          code: -31007,
          message: 'Transaction bekor qilinmadi',
        },
        id,
      });
    }

    // Booking'ni cancelled qilish
    await pool.query(
      'UPDATE bookings SET status = \'cancelled\' WHERE id = $1',
      [payment.rows[0].booking_id]
    );

    return res.json({
      jsonrpc: '2.0',
      result: {
        transaction,
        state: -2, // CANCELLED
        cancel_time: Date.now(),
      },
      id,
    });
  } catch (err) {
    console.error('handlePaymeCancelTransaction error:', err);
    return res.json({
      jsonrpc: '2.0',
      error: {
        code: -32600,
        message: 'Server error',
      },
      id,
    });
  }
}

async function handlePaymeCheckStatus(params, id, res) {
  const { transaction } = params;

  try {
    const payment = await pool.query(
      'SELECT status FROM payments WHERE provider_tx_id = $1',
      [transaction]
    );

    if (payment.rows.length === 0) {
      return res.json({
        jsonrpc: '2.0',
        error: {
          code: -31003,
          message: 'Transaction topilmadi',
        },
        id,
      });
    }

    const state = payment.rows[0].status === 'paid' ? 2 : 1;

    return res.json({
      jsonrpc: '2.0',
      result: {
        transaction,
        state,
        perform_time: Date.now(),
      },
      id,
    });
  } catch (err) {
    console.error('handlePaymeCheckStatus error:', err);
    return res.json({
      jsonrpc: '2.0',
      error: {
        code: -32600,
        message: 'Server error',
      },
      id,
    });
  }
}

// =====================================================================
// 4. GET /api/payments/:bookingId — to'lovni tekshir
// =====================================================================
async function getPaymentStatus(req, res) {
  const { bookingId } = req.params;

  try {
    const result = await pool.query(
      'SELECT id, provider, status, amount, paid_at FROM payments WHERE booking_id = $1 ORDER BY created_at DESC LIMIT 1',
      [bookingId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'To\'lov topilmadi' });
    }

    return res.json({ payment: result.rows[0] });
  } catch (err) {
    console.error('getPaymentStatus error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

module.exports = {
  initiatePayment,
  clickPrepare,
  clickComplete,
  paymeInvoke,
  getPaymentStatus,
};
