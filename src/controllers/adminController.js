const pool = require('../config/db');

// =====================================================================
// 1. GET /api/admin/teachers/pending — verifikatsiya kutayotgan o'qituvchilar
// =====================================================================
async function getPendingTeachers(req, res) {
  const { page = 1, limit = 20 } = req.query;

  try {
    const offset = (page - 1) * limit;

    const result = await pool.query(
      `SELECT 
        u.id, u.full_name, u.phone, u.email, u.created_at,
        tp.bio, tp.experience_years, tp.price_per_hour,
        tp.verification_doc_url, tp.verification_status, tp.city
       FROM teacher_profiles tp
       JOIN users u ON tp.user_id = u.id
       WHERE tp.verification_status IN ('unverified', 'pending')
       ORDER BY u.created_at ASC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM teacher_profiles WHERE verification_status IN ('unverified', 'pending')`
    );

    return res.json({
      teachers: result.rows,
      total: parseInt(countResult.rows[0].count, 10),
      page: Number(page),
      limit: Number(limit),
    });
  } catch (err) {
    console.error('getPendingTeachers error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 2. PATCH /api/admin/teachers/:id/verify — o'qituvchini tasdiqlash
// =====================================================================
async function verifyTeacher(req, res) {
  const { id } = req.params;

  try {
    const check = await pool.query(
      'SELECT user_id FROM teacher_profiles WHERE user_id = $1',
      [id]
    );
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'O\'qituvchi profili topilmadi' });
    }

    const result = await pool.query(
      `UPDATE teacher_profiles
       SET verification_status = 'verified', updated_at = now()
       WHERE user_id = $1
       RETURNING *`,
      [id]
    );

    // Foydalanuvchi statusini ham faollashtirish
    await pool.query(
      `UPDATE users SET status = 'active' WHERE id = $1 AND status = 'pending_verification'`,
      [id]
    );

    // TODO: O'qituvchiga SMS/email bildirishnoma yuborish

    return res.json({ profile: result.rows[0] });
  } catch (err) {
    console.error('verifyTeacher error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 3. PATCH /api/admin/teachers/:id/reject — o'qituvchini rad etish
// =====================================================================
async function rejectTeacher(req, res) {
  const { id } = req.params;
  const { reason } = req.body;

  try {
    const check = await pool.query(
      'SELECT user_id FROM teacher_profiles WHERE user_id = $1',
      [id]
    );
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'O\'qituvchi profili topilmadi' });
    }

    const result = await pool.query(
      `UPDATE teacher_profiles
       SET verification_status = 'rejected', updated_at = now()
       WHERE user_id = $1
       RETURNING *`,
      [id]
    );

    // TODO: rad etish sababini alohida jadvalga yozish va o'qituvchiga xabar berish (reason parametri)

    return res.json({ profile: result.rows[0], reason: reason || null });
  } catch (err) {
    console.error('rejectTeacher error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 4. GET /api/admin/users — barcha foydalanuvchilarni ko'rish (filter bilan)
// =====================================================================
async function getUsers(req, res) {
  const { role, status, search, page = 1, limit = 20 } = req.query;

  try {
    const offset = (page - 1) * limit;
    let query = `SELECT id, full_name, phone, email, role, status, created_at, last_login_at FROM users WHERE 1=1`;
    const params = [];

    if (role) {
      params.push(role);
      query += ` AND role = $${params.length}`;
    }
    if (status) {
      params.push(status);
      query += ` AND status = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (full_name ILIKE $${params.length} OR phone ILIKE $${params.length} OR email ILIKE $${params.length})`;
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    return res.json({ users: result.rows, page: Number(page), limit: Number(limit) });
  } catch (err) {
    console.error('getUsers error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 5. PATCH /api/admin/users/:id/block — foydalanuvchini bloklash
// =====================================================================
async function blockUser(req, res) {
  const { id } = req.params;
  const { reason } = req.body;

  try {
    // Adminning o'zini bloklashiga yo'l qo'ymaslik
    if (id === req.user.id) {
      return res.status(400).json({ error: 'O\'zingizni bloklay olmaysiz' });
    }

    const result = await pool.query(
      `UPDATE users SET status = 'blocked', updated_at = now() WHERE id = $1 RETURNING id, full_name, status`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    }

    // Barcha faol refresh tokenlarini bekor qilish (majburiy chiqish)
    await pool.query(
      `UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`,
      [id]
    );

    // TODO: reason'ni audit-log jadvaliga yozish

    return res.json({ user: result.rows[0], reason: reason || null });
  } catch (err) {
    console.error('blockUser error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 6. PATCH /api/admin/users/:id/unblock — blokdan chiqarish
// =====================================================================
async function unblockUser(req, res) {
  const { id } = req.params;

  try {
    const result = await pool.query(
      `UPDATE users SET status = 'active', updated_at = now() WHERE id = $1 RETURNING id, full_name, status`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    }

    return res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('unblockUser error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 7. GET /api/admin/stats — asosiy dashboard statistikasi
// =====================================================================
async function getDashboardStats(req, res) {
  try {
    const [users, teachers, bookings, revenue, pendingVerifications] = await Promise.all([
      pool.query(`SELECT role, COUNT(*) FROM users GROUP BY role`),
      pool.query(`SELECT verification_status, COUNT(*) FROM teacher_profiles GROUP BY verification_status`),
      pool.query(`SELECT status, COUNT(*) FROM bookings GROUP BY status`),
      pool.query(
        `SELECT COALESCE(SUM(amount * 0.15), 0) as commission_total
         FROM payments WHERE status = 'paid' AND paid_at >= now() - interval '30 days'`
      ),
      pool.query(`SELECT COUNT(*) FROM teacher_profiles WHERE verification_status IN ('unverified', 'pending')`),
    ]);

    return res.json({
      usersByRole: users.rows,
      teachersByVerification: teachers.rows,
      bookingsByStatus: bookings.rows,
      last30DaysCommission: Number(revenue.rows[0].commission_total),
      pendingVerificationsCount: parseInt(pendingVerifications.rows[0].count, 10),
    });
  } catch (err) {
    console.error('getDashboardStats error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 8. POST /api/admin/subjects — yangi fan qo'shish (fan katalogini boshqarish)
// =====================================================================
async function createSubject(req, res) {
  const { nameUz, nameRu, category, slug } = req.body;

  try {
    const existing = await pool.query('SELECT id FROM subjects WHERE slug = $1', [slug]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Bu slug bilan fan allaqachon mavjud' });
    }

    const result = await pool.query(
      `INSERT INTO subjects (name_uz, name_ru, category, slug) VALUES ($1, $2, $3, $4) RETURNING *`,
      [nameUz, nameRu || null, category || null, slug]
    );

    return res.status(201).json({ subject: result.rows[0] });
  } catch (err) {
    console.error('createSubject error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 9. GET /api/admin/bookings/disputed — nizoli bronlar (no_show, cancelled)
// =====================================================================
async function getDisputedBookings(req, res) {
  const { page = 1, limit = 20 } = req.query;

  try {
    const offset = (page - 1) * limit;

    const result = await pool.query(
      `SELECT 
        b.id, b.status, b.scheduled_at, b.price_amount, b.created_at,
        st.full_name as student_name, st.phone as student_phone,
        tt.full_name as teacher_name, tt.phone as teacher_phone,
        p.status as payment_status, p.provider
       FROM bookings b
       JOIN users st ON b.student_id = st.id
       JOIN users tt ON b.teacher_id = tt.id
       LEFT JOIN payments p ON p.booking_id = b.id
       WHERE b.status = 'no_show'
       ORDER BY b.scheduled_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    return res.json({ bookings: result.rows, page: Number(page), limit: Number(limit) });
  } catch (err) {
    console.error('getDisputedBookings error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

module.exports = {
  getPendingTeachers,
  verifyTeacher,
  rejectTeacher,
  getUsers,
  blockUser,
  unblockUser,
  getDashboardStats,
  createSubject,
  getDisputedBookings,
};
