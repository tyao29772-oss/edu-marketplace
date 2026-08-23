const pool = require('../config/db');

// =====================================================================
// 1. GET /api/subjects — barcha fanlarni olish (public)
// =====================================================================
async function getAllSubjects(req, res) {
  const { category, search } = req.query;

  try {
    let query = 'SELECT id, name_uz, name_ru, category, slug FROM subjects';
    const params = [];

    if (category) {
      query += ` WHERE category = $1`;
      params.push(category);
    }

    if (search) {
      const searchParam = `%${search}%`;
      if (params.length > 0) {
        query += ` AND (name_uz ILIKE $2 OR name_ru ILIKE $2)`;
        params.push(searchParam);
      } else {
        query += ` WHERE (name_uz ILIKE $1 OR name_ru ILIKE $1)`;
        params.push(searchParam);
      }
    }

    query += ' ORDER BY name_uz ASC';

    const result = await pool.query(query, params);
    return res.json({ subjects: result.rows });
  } catch (err) {
    console.error('getAllSubjects error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 2. GET /api/subjects/:id — bitta fanni olish
// =====================================================================
async function getSubjectById(req, res) {
  const { id } = req.params;

  try {
    const result = await pool.query(
      'SELECT id, name_uz, name_ru, category, slug FROM subjects WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Fan topilmadi' });
    }

    return res.json({ subject: result.rows[0] });
  } catch (err) {
    console.error('getSubjectById error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// =====================================================================
// 3. GET /api/subjects/:id/teachers — bu fan uchun o'qituvchilarni olish
// =====================================================================
async function getTeachersBySubject(req, res) {
  const { id } = req.params;
  const { page = 1, limit = 10 } = req.query;

  try {
    const offset = (page - 1) * limit;

    const result = await pool.query(
      `SELECT 
        tp.user_id, u.full_name, u.avatar_url,
        tp.bio, tp.price_per_hour, tp.rating_avg, tp.rating_count, tp.city
       FROM teacher_profiles tp
       JOIN users u ON tp.user_id = u.id
       WHERE tp.user_id IN (
         SELECT teacher_id FROM teacher_subjects WHERE subject_id = $1
       ) AND u.status = 'active' AND tp.verification_status = 'verified'
       ORDER BY tp.rating_avg DESC
       LIMIT $2 OFFSET $3`,
      [id, limit, offset]
    );

    return res.json({ teachers: result.rows, page, limit });
  } catch (err) {
    console.error('getTeachersBySubject error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

module.exports = {
  getAllSubjects,
  getSubjectById,
  getTeachersBySubject,
};
