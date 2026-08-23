const pool = require('../config/db');

// =====================================================================
// 1. POST /api/bookings — dars bron qilish (faqat o'quvchi)
// =====================================================================
async function createBooking(req, res) {
  const studentId = req.user.id;
  const { teacherId, subjectId, scheduledAt, durationMin } = req.body;

  try {
    // O'quvchi mavjudligini tekshir
    const studentCheck = await pool.query(
      'SELECT id FROM users WHERE id = $1 AND role = \'student\'',
      [studentId]
    );
    if (studentCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Siz o\'quvchi emasiz' });
    }

    // O'qituvchi profili mavjudligini va verifikasiyasini tekshir
    const teacherCheck = await pool.query(
      `SELECT tp.price_per_hour, u.status FROM teacher_profiles tp
       JOIN users u ON tp.user_id = u.id
       WHERE tp.user_id = $1 AND tp.verification_status = 'verified'`,
      [teacherId]
    );
    if (teacherCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Verifikatsiyalangan o\'qituvchi topilmadi' });
    }

    if (teacherCheck.rows[0].status === 'blocked') {
      return res.status(403).json({ error: 'O\'qituvchi bloklangan' });
    }

    const pricePerHour = teacherCheck.rows[0].price_per_hour;

    // Vaqtni tekshir (kelajakda bo'lishi kerak)
    const scheduledDate = new Date(scheduledAt);
    if (scheduledDate <= new Date()) {
      return res.status(400).json({ error: 'Dars kelajakdagi vaqtda bo\'lishi kerak' });
    }

    // Bron qilish uchun qo'l kelgan vaqt 30 daqiqabilan oldin
    const now = new Date();
    const minutesBefore = Math.round((scheduledDate - now) / 60000);
    if (minutesBefore < 30) {
      return res.status(400).json({ error: 'Darsni kamida 30 daqiqa oldin bron qilish kerak' });
    }

    // Narxni hisoblash
    const durationHours = (durationMin || 60) / 60;
    const priceAmount = (pricePerHour * durationHours).toFixed(2);

    const result = await pool.query(
      `INSERT INTO bookings (student_id, teacher_id, subject_id, scheduled_at, duration_min, price_amount, commission_pct, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
       RETURNING *`,
      [studentId, teacherId, subjectId, scheduledAt, durationMin || 60, priceAmount, 15.0]
    );

    return res.status(201).json({ booking: result.rows[0] });
  } catch (err) {
    console.error('createBooking error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 2. GET /api/bookings/me — mening bronlarni ko'rish (o'quvchi va o'qituvchi)
// =====================================================================
async function getMyBookings(req, res) {
  const userId = req.user.id;
  const { status, page = 1, limit = 10 } = req.query;

  try {
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        b.id, b.student_id, b.teacher_id, b.subject_id, b.scheduled_at,
        b.duration_min, b.status, b.price_amount, b.commission_pct,
        s.name_uz, s.name_ru,
        st.full_name as student_name,
        tt.full_name as teacher_name
      FROM bookings b
      LEFT JOIN subjects s ON b.subject_id = s.id
      JOIN users st ON b.student_id = st.id
      JOIN users tt ON b.teacher_id = tt.id
      WHERE (b.student_id = $1 OR b.teacher_id = $1)
    `;
    const params = [userId];

    if (status) {
      query += ` AND b.status = $${params.length + 1}`;
      params.push(status);
    }

    query += ` ORDER BY b.scheduled_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    return res.json({ bookings: result.rows, page, limit });
  } catch (err) {
    console.error('getMyBookings error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 3. GET /api/bookings/:id — bitta bronni ko'rish
// =====================================================================
async function getBookingById(req, res) {
  const userId = req.user.id;
  const { id } = req.params;

  try {
    const result = await pool.query(
      `SELECT 
        b.id, b.student_id, b.teacher_id, b.subject_id, b.scheduled_at,
        b.duration_min, b.status, b.price_amount, b.commission_pct, b.meeting_url,
        s.name_uz, s.name_ru,
        st.full_name as student_name, st.phone as student_phone,
        tt.full_name as teacher_name, tt.phone as teacher_phone
       FROM bookings b
       LEFT JOIN subjects s ON b.subject_id = s.id
       JOIN users st ON b.student_id = st.id
       JOIN users tt ON b.teacher_id = tt.id
       WHERE b.id = $1 AND (b.student_id = $2 OR b.teacher_id = $2)`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Bron topilmadi' });
    }

    return res.json({ booking: result.rows[0] });
  } catch (err) {
    console.error('getBookingById error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 4. PATCH /api/bookings/:id/confirm — bronni tasdiqlash (o'qituvchi)
// =====================================================================
async function confirmBooking(req, res) {
  const userId = req.user.id;
  const { id } = req.params;

  try {
    const booking = await pool.query(
      'SELECT teacher_id, status FROM bookings WHERE id = $1',
      [id]
    );

    if (booking.rows.length === 0) {
      return res.status(404).json({ error: 'Bron topilmadi' });
    }

    if (booking.rows[0].teacher_id !== userId) {
      return res.status(403).json({ error: 'Faqat o\'qituvchi bronni tasdiqlashi mumkin' });
    }

    if (booking.rows[0].status !== 'pending') {
      return res.status(400).json({ error: 'Faqat pending bronni tasdiqlash mumkin' });
    }

    const result = await pool.query(
      'UPDATE bookings SET status = \'confirmed\' WHERE id = $1 RETURNING *',
      [id]
    );

    // TODO: O'quvchiga SMS/email bildirishnoma yuborish

    return res.json({ booking: result.rows[0] });
  } catch (err) {
    console.error('confirmBooking error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 5. PATCH /api/bookings/:id/cancel — bronni bekor qilish
// =====================================================================
async function cancelBooking(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  const { reason } = req.body;

  try {
    const booking = await pool.query(
      'SELECT student_id, teacher_id, status, scheduled_at FROM bookings WHERE id = $1',
      [id]
    );

    if (booking.rows.length === 0) {
      return res.status(404).json({ error: 'Bron topilmadi' });
    }

    const b = booking.rows[0];

    // Faqat o'quvchi yoki o'qituvchi bekor qilishi mumkin
    if (b.student_id !== userId && b.teacher_id !== userId) {
      return res.status(403).json({ error: 'Ruxsatingiz yo\'q' });
    }

    // Cancelled bo'lmasligi kerak
    if (b.status === 'cancelled' || b.status === 'completed') {
      return res.status(400).json({ error: `${b.status} bronni o'zgartirish mumkin emas` });
    }

    // Dars 2 soat oldin bekor qilinishi kerak (penalti yo'q)
    const hoursUntil = (new Date(b.scheduled_at) - new Date()) / 3600000;
    if (hoursUntil < 2) {
      return res.status(400).json({
        error: 'Darsdan 2 soat oldin bekor qilinmasligi mumkin (penalti)',
        reason: 'Juda kechroq',
      });
    }

    const result = await pool.query(
      'UPDATE bookings SET status = \'cancelled\' WHERE id = $1 RETURNING *',
      [id]
    );

    // TODO: Qaytaruvni qayta boshlash (agar to'lov bo'lgan bo'lsa)

    return res.json({ booking: result.rows[0] });
  } catch (err) {
    console.error('cancelBooking error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 6. PATCH /api/bookings/:id/complete — darsni tugallash (o'qituvchi)
// =====================================================================
async function completeBooking(req, res) {
  const userId = req.user.id;
  const { id } = req.params;

  try {
    const booking = await pool.query(
      'SELECT teacher_id, status, scheduled_at FROM bookings WHERE id = $1',
      [id]
    );

    if (booking.rows.length === 0) {
      return res.status(404).json({ error: 'Bron topilmadi' });
    }

    const b = booking.rows[0];

    if (b.teacher_id !== userId) {
      return res.status(403).json({ error: 'Faqat o\'qituvchi darsni tugallashi mumkin' });
    }

    if (b.status !== 'confirmed') {
      return res.status(400).json({ error: 'Faqat confirmed bronni tugallash mumkin' });
    }

    // Dars vaqti o'tgan bo'lishi kerak
    if (new Date() < new Date(b.scheduled_at)) {
      return res.status(400).json({ error: 'Dars vaqti hali o\'tmagan' });
    }

    const result = await pool.query(
      `UPDATE bookings SET status = 'completed' WHERE id = $1 RETURNING *`,
      [id]
    );

    // O'qituvchining to'liq dars sonini yangilash
    await pool.query(
      `UPDATE teacher_profiles SET total_lessons_completed = total_lessons_completed + 1 
       WHERE user_id = (SELECT teacher_id FROM bookings WHERE id = $1)`,
      [id]
    );

    return res.json({ booking: result.rows[0] });
  } catch (err) {
    console.error('completeBooking error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 7. PATCH /api/bookings/:id/no-show — dars bo'lmay qoldi (o'qituvchi)
// =====================================================================
async function markNoShow(req, res) {
  const userId = req.user.id;
  const { id } = req.params;

  try {
    const booking = await pool.query(
      'SELECT teacher_id, status FROM bookings WHERE id = $1',
      [id]
    );

    if (booking.rows.length === 0) {
      return res.status(404).json({ error: 'Bron topilmadi' });
    }

    if (booking.rows[0].teacher_id !== userId) {
      return res.status(403).json({ error: 'Faqat o\'qituvchi belgilashi mumkin' });
    }

    if (booking.rows[0].status !== 'confirmed') {
      return res.status(400).json({ error: 'Faqat confirmed bronni no-show qilish mumkin' });
    }

    const result = await pool.query(
      `UPDATE bookings SET status = 'no_show' WHERE id = $1 RETURNING *`,
      [id]
    );

    // TODO: O'qituvchining reyting bilantaasiri (penalti)

    return res.json({ booking: result.rows[0] });
  } catch (err) {
    console.error('markNoShow error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 8. POST /api/bookings/:id/review — darsga sharh va reyting qo'shish (o'quvchi)
// =====================================================================
async function addReview(req, res) {
  const userId = req.user.id;
  const { id } = req.params;
  const { rating, comment } = req.body;

  try {
    // Reyting 1-5 orasida bo'lishi kerak
    if (typeof rating !== 'number' || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Reyting 1-5 orasida bo\'lishi kerak' });
    }

    const booking = await pool.query(
      'SELECT student_id, teacher_id, status FROM bookings WHERE id = $1',
      [id]
    );

    if (booking.rows.length === 0) {
      return res.status(404).json({ error: 'Bron topilmadi' });
    }

    if (booking.rows[0].student_id !== userId) {
      return res.status(403).json({ error: 'Faqat o\'quvchi sharh qo\'sha oladi' });
    }

    if (booking.rows[0].status !== 'completed') {
      return res.status(400).json({ error: 'Faqat tugallangan darsga sharh qo\'shish mumkin' });
    }

    // Bron uchun allaqachon sharh bor bormi?
    const existingReview = await pool.query(
      'SELECT id FROM reviews WHERE booking_id = $1',
      [id]
    );
    if (existingReview.rows.length > 0) {
      return res.status(409).json({ error: 'Bu darsga allaqachon sharh qo\'shilgan' });
    }

    const result = await pool.query(
      `INSERT INTO reviews (booking_id, student_id, teacher_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [id, booking.rows[0].student_id, booking.rows[0].teacher_id, rating, comment || null]
    );

    // O'qituvchining o'rtacha reyting va hisobini yangilash
    const ratingStats = await pool.query(
      `SELECT AVG(rating)::NUMERIC(3,2) as avg_rating, COUNT(*) as count
       FROM reviews WHERE teacher_id = $1`,
      [booking.rows[0].teacher_id]
    );

    const { avg_rating, count } = ratingStats.rows[0];

    await pool.query(
      `UPDATE teacher_profiles
       SET rating_avg = $1, rating_count = $2
       WHERE user_id = $3`,
      [avg_rating || 0, count, booking.rows[0].teacher_id]
    );

    return res.status(201).json({ review: result.rows[0] });
  } catch (err) {
    console.error('addReview error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 9. GET /api/bookings/:id/reviews — darsga berilgan sharhlarni ko'rish
// =====================================================================
async function getBookingReview(req, res) {
  const { id } = req.params;

  try {
    const result = await pool.query(
      `SELECT 
        r.id, r.rating, r.comment, r.created_at,
        u.full_name, u.avatar_url
       FROM reviews r
       JOIN users u ON r.student_id = u.id
       WHERE r.booking_id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Sharh topilmadi' });
    }

    return res.json({ review: result.rows[0] });
  } catch (err) {
    console.error('getBookingReview error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  confirmBooking,
  cancelBooking,
  completeBooking,
  markNoShow,
  addReview,
  getBookingReview,
};
