const pool = require('../config/db');

// =====================================================================
// 1. GET /api/teachers/:id — o'qituvchi profili olish (public)
// =====================================================================
async function getTeacherProfile(req, res) {
  const { id } = req.params;

  try {
    const result = await pool.query(
      `SELECT 
        u.id, u.full_name, u.avatar_url, u.created_at,
        tp.bio, tp.experience_years, tp.price_per_hour, tp.currency,
        tp.video_intro_url, tp.verification_status, tp.rating_avg,
        tp.rating_count, tp.total_lessons_completed, tp.is_online,
        tp.is_offline, tp.city
       FROM teacher_profiles tp
       JOIN users u ON tp.user_id = u.id
       WHERE tp.user_id = $1 AND u.status = 'active'`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'O\'qituvchi topilmadi' });
    }

    const teacher = result.rows[0];

    // Fanlar ro'yxatini qo'sh
    const subjects = await pool.query(
      `SELECT ts.subject_id, s.name_uz, s.name_ru, s.category
       FROM teacher_subjects ts
       JOIN subjects s ON ts.subject_id = s.id
       WHERE ts.teacher_id = $1`,
      [id]
    );

    teacher.subjects = subjects.rows;

    // Bo'sh vaqtlarni qo'sh
    const availability = await pool.query(
      `SELECT id, weekday, start_time, end_time, is_recurring
       FROM teacher_availability
       WHERE teacher_id = $1`,
      [id]
    );

    teacher.availability = availability.rows;

    return res.json({ teacher });
  } catch (err) {
    console.error('getTeacherProfile error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 2. PUT /api/teachers/profile — o'z profilini yangilash (faqat o'qituvchi)
// =====================================================================
async function updateTeacherProfile(req, res) {
  const userId = req.user.id;
  const {
    bio,
    experienceYears,
    pricePerHour,
    videoIntroUrl,
    isOnline,
    isOffline,
    city,
  } = req.body;

  try {
    // O'qituvchi profili mavjudligini tekshir
    const check = await pool.query(
      'SELECT user_id FROM teacher_profiles WHERE user_id = $1',
      [userId]
    );

    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'O\'qituvchi profili topilmadi' });
    }

    const result = await pool.query(
      `UPDATE teacher_profiles
       SET bio = COALESCE($1, bio),
           experience_years = COALESCE($2, experience_years),
           price_per_hour = COALESCE($3, price_per_hour),
           video_intro_url = COALESCE($4, video_intro_url),
           is_online = COALESCE($5, is_online),
           is_offline = COALESCE($6, is_offline),
           city = COALESCE($7, city),
           updated_at = now()
       WHERE user_id = $1
       RETURNING *`,
      [
        userId,
        experienceYears,
        pricePerHour,
        videoIntroUrl,
        isOnline,
        isOffline,
        city,
      ]
    );

    return res.json({ profile: result.rows[0] });
  } catch (err) {
    console.error('updateTeacherProfile error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 3. POST /api/teachers/subjects — o'qituvchiga fan qo'shish
// =====================================================================
async function addTeacherSubject(req, res) {
  const userId = req.user.id;
  const { subjectId } = req.body;

  try {
    // Fan mavjudligini tekshir
    const subjectCheck = await pool.query(
      'SELECT id FROM subjects WHERE id = $1',
      [subjectId]
    );
    if (subjectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Fan topilmadi' });
    }

    // Duplikatni oldini ol
    const existing = await pool.query(
      'SELECT * FROM teacher_subjects WHERE teacher_id = $1 AND subject_id = $2',
      [userId, subjectId]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Bu fan allaqachon qo\'shilgan' });
    }

    await pool.query(
      'INSERT INTO teacher_subjects (teacher_id, subject_id) VALUES ($1, $2)',
      [userId, subjectId]
    );

    return res.status(201).json({ message: 'Fan muvaffaqiyatli qo\'shildi' });
  } catch (err) {
    console.error('addTeacherSubject error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 4. DELETE /api/teachers/subjects/:subjectId — fan o'chirish
// =====================================================================
async function removeTeacherSubject(req, res) {
  const userId = req.user.id;
  const { subjectId } = req.params;

  try {
    const result = await pool.query(
      'DELETE FROM teacher_subjects WHERE teacher_id = $1 AND subject_id = $2 RETURNING *',
      [userId, subjectId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Fan topilmadi' });
    }

    return res.status(204).send();
  } catch (err) {
    console.error('removeTeacherSubject error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 5. GET /api/teachers/subjects — o'qituvchining barcha fanlarini olish
// =====================================================================
async function getTeacherSubjects(req, res) {
  const userId = req.user.id;

  try {
    const result = await pool.query(
      `SELECT ts.subject_id, s.name_uz, s.name_ru, s.category
       FROM teacher_subjects ts
       JOIN subjects s ON ts.subject_id = s.id
       WHERE ts.teacher_id = $1`,
      [userId]
    );

    return res.json({ subjects: result.rows });
  } catch (err) {
    console.error('getTeacherSubjects error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 6. POST /api/teachers/availability — bo'sh vaqt qo'shish
// =====================================================================
async function addAvailability(req, res) {
  const userId = req.user.id;
  const { weekday, startTime, endTime, isRecurring } = req.body;

  try {
    // weekday tekshiri (0-6)
    if (typeof weekday !== 'number' || weekday < 0 || weekday > 6) {
      return res.status(400).json({ error: 'Weekday 0-6 oraligida bo\'lishi kerak' });
    }

    // time formatini tekshir (HH:MM:SS)
    const timeRegex = /^([0-1]\d|2[0-3]):([0-5]\d):([0-5]\d)$/;
    if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
      return res.status(400).json({ error: 'Vaqt HH:MM:SS formatida bo\'lishi kerak' });
    }

    // Start < End tekshiri
    if (startTime >= endTime) {
      return res.status(400).json({ error: 'Boshlanish vaqti tugash vaqtidan oldin bo\'lishi kerak' });
    }

    const result = await pool.query(
      `INSERT INTO teacher_availability (teacher_id, weekday, start_time, end_time, is_recurring)
       VALUES ($1, $2, $3, $4, COALESCE($5, true))
       RETURNING *`,
      [userId, weekday, startTime, endTime, isRecurring]
    );

    return res.status(201).json({ availability: result.rows[0] });
  } catch (err) {
    console.error('addAvailability error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 7. DELETE /api/teachers/availability/:id — bo'sh vaqtni o'chirish
// =====================================================================
async function removeAvailability(req, res) {
  const userId = req.user.id;
  const { id } = req.params;

  try {
    const result = await pool.query(
      'DELETE FROM teacher_availability WHERE id = $1 AND teacher_id = $2 RETURNING *',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Bo\'sh vaqt topilmadi' });
    }

    return res.status(204).send();
  } catch (err) {
    console.error('removeAvailability error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 8. GET /api/teachers/search — o'qituvchi qidirish (public)
// =====================================================================
async function searchTeachers(req, res) {
  const { subjectId, minPrice, maxPrice, city, page = 1, limit = 10 } = req.query;

  try {
    const offset = (page - 1) * limit;
    let query = `
      SELECT DISTINCT
        tp.user_id, u.full_name, u.avatar_url,
        tp.bio, tp.price_per_hour, tp.rating_avg,
        tp.rating_count, tp.city
      FROM teacher_profiles tp
      JOIN users u ON tp.user_id = u.id
      WHERE u.status = 'active' AND tp.verification_status = 'verified'
    `;
    const params = [];

    if (subjectId) {
      query += ` AND tp.user_id IN (
        SELECT teacher_id FROM teacher_subjects WHERE subject_id = $1
      )`;
      params.push(subjectId);
    }

    if (minPrice) {
      query += ` AND tp.price_per_hour >= $${params.length + 1}`;
      params.push(minPrice);
    }

    if (maxPrice) {
      query += ` AND tp.price_per_hour <= $${params.length + 1}`;
      params.push(maxPrice);
    }

    if (city) {
      query += ` AND tp.city ILIKE $${params.length + 1}`;
      params.push(`%${city}%`);
    }

    query += ` ORDER BY tp.rating_avg DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    return res.json({ teachers: result.rows, page, limit });
  } catch (err) {
    console.error('searchTeachers error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

module.exports = {
  getTeacherProfile,
  updateTeacherProfile,
  addTeacherSubject,
  removeTeacherSubject,
  getTeacherSubjects,
  addAvailability,
  removeAvailability,
  searchTeachers,
};
