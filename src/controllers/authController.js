const bcrypt = require('bcrypt');
const pool = require('../config/db');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} = require('../utils/token');

const SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10);

// ---------------------------------------------------------------------
// POST /api/auth/register
// ---------------------------------------------------------------------
async function register(req, res) {
  const { fullName, phone, email, password, role } = req.body;

  try {
    const existing = await pool.query(
      'SELECT id FROM users WHERE phone = $1 OR (email IS NOT NULL AND email = $2)',
      [phone, email || null]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Bu telefon yoki email allaqachon ro\'yxatdan o\'tgan' });
    }

    const allowedRoles = ['student', 'teacher'];
    const finalRole = allowedRoles.includes(role) ? role : 'student';
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const result = await pool.query(
      `INSERT INTO users (full_name, phone, email, password_hash, role, status)
       VALUES ($1, $2, $3, $4, $5, 'pending_verification')
       RETURNING id, full_name, phone, email, role, status, created_at`,
      [fullName, phone, email || null, passwordHash, finalRole]
    );

    const user = result.rows[0];

    // Agar o'qituvchi bo'lsa, bo'sh teacher_profiles yozuvi yaratamiz
    if (finalRole === 'teacher') {
      await pool.query(
        'INSERT INTO teacher_profiles (user_id) VALUES ($1)',
        [user.id]
      );
    }

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    await saveRefreshToken(user.id, refreshToken, req);

    return res.status(201).json({
      user,
      accessToken,
      refreshToken,
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// ---------------------------------------------------------------------
// POST /api/auth/login
// ---------------------------------------------------------------------
async function login(req, res) {
  const { phone, password } = req.body;

  try {
    const result = await pool.query(
      `SELECT id, full_name, phone, email, password_hash, role, status
       FROM users WHERE phone = $1`,
      [phone]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Telefon raqam yoki parol noto\'g\'ri' });
    }

    const user = result.rows[0];

    if (user.status === 'blocked') {
      return res.status(403).json({ error: 'Hisobingiz bloklangan. Qo\'llab-quvvatlash bilan bog\'laning' });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Telefon raqam yoki parol noto\'g\'ri' });
    }

    delete user.password_hash;

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    await saveRefreshToken(user.id, refreshToken, req);

    await pool.query('UPDATE users SET last_login_at = now() WHERE id = $1', [user.id]);

    return res.json({ user, accessToken, refreshToken });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// ---------------------------------------------------------------------
// POST /api/auth/refresh
// ---------------------------------------------------------------------
async function refresh(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ error: 'refreshToken talab qilinadi' });
  }

  try {
    const payload = verifyRefreshToken(refreshToken);
    const tokenHash = hashToken(refreshToken);

    const result = await pool.query(
      `SELECT id, user_id, revoked_at, expires_at FROM refresh_tokens
       WHERE token_hash = $1`,
      [tokenHash]
    );

    const stored = result.rows[0];
    if (!stored || stored.revoked_at || new Date(stored.expires_at) < new Date()) {
      return res.status(401).json({ error: 'Refresh token yaroqsiz. Qayta kiring' });
    }

    const userResult = await pool.query(
      'SELECT id, role, status FROM users WHERE id = $1',
      [payload.sub]
    );
    const user = userResult.rows[0];
    if (!user || user.status === 'blocked') {
      return res.status(403).json({ error: 'Hisob mavjud emas yoki bloklangan' });
    }

    // Eski tokenni bekor qilib, yangisini beramiz (rotation)
    await pool.query('UPDATE refresh_tokens SET revoked_at = now() WHERE id = $1', [stored.id]);

    const newAccessToken = signAccessToken(user);
    const newRefreshToken = signRefreshToken(user);
    await saveRefreshToken(user.id, newRefreshToken, req);

    return res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch (err) {
    return res.status(401).json({ error: 'Refresh token yaroqsiz yoki muddati o\'tgan' });
  }
}

// ---------------------------------------------------------------------
// POST /api/auth/logout
// ---------------------------------------------------------------------
async function logout(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ error: 'refreshToken talab qilinadi' });
  }

  try {
    const tokenHash = hashToken(refreshToken);
    await pool.query(
      'UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1',
      [tokenHash]
    );
    return res.status(204).send();
  } catch (err) {
    console.error('Logout error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// ---------------------------------------------------------------------
// GET /api/auth/me
// ---------------------------------------------------------------------
async function me(req, res) {
  try {
    const result = await pool.query(
      `SELECT id, full_name, phone, email, role, status, avatar_url, created_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    }
    return res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('Me error:', err);
    return res.status(500).json({ error: 'Serverda xatolik yuz berdi' });
  }
}

// ---------------------------------------------------------------------
// Yordamchi: refresh tokenni bazaga saqlash
// ---------------------------------------------------------------------
async function saveRefreshToken(userId, refreshToken, req) {
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30); // JWT_REFRESH_EXPIRES_IN bilan mos

  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, user_agent, ip_address, expires_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, tokenHash, req.headers['user-agent'] || null, req.ip, expiresAt]
  );
}

module.exports = { register, login, refresh, logout, me };
