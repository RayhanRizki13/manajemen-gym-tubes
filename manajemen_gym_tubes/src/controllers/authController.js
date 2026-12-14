const crypto = require('crypto');
const pool = require('../config/db');

const sessions = new Map();

// REGISTER
async function register(req, res) {
  try {
    const {
      nama,
      email,
      password,
      no_telepon,
      alamat
    } = req.body || {};

    if (
      typeof nama !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !nama.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Nama, email, dan password wajib diisi.'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: 'Password minimal 8 karakter.'
      });
    }

    const emailBersih = email.trim().toLowerCase();

    const [existing] = await pool.execute(
      'SELECT user_id FROM users WHERE email = ? LIMIT 1',
      [emailBersih]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: 'Email sudah terdaftar.'
      });
    }

    // Password disimpan sebagai teks biasa untuk demo lokal.
    await pool.execute(
      `INSERT INTO users
       (nama, email, password_hash, no_telepon, alamat, role, status_akun)
       VALUES (?, ?, ?, ?, ?, 'MEMBER', 'AKTIF')`,
      [
        nama.trim(),
        emailBersih,
        password,
        typeof no_telepon === 'string' && no_telepon.trim()
          ? no_telepon.trim()
          : null,
        typeof alamat === 'string' && alamat.trim()
          ? alamat.trim()
          : null
      ]
    );

    return res.status(201).json({
      message: 'Registrasi berhasil! Silakan login.'
    });

  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Email sudah terdaftar.'
      });
    }

    console.error('Register error:', err.message);

    return res.status(500).json({
      message: 'Terjadi kesalahan server.'
    });
  }
}

// LOGIN
async function login(req, res) {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Email dan password wajib diisi.'
      });
    }

    const [rows] = await pool.execute(
      `SELECT user_id, nama, email, password_hash,
              no_telepon, alamat, role, status_akun
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [email.trim().toLowerCase()]
    );

    if (!rows.length) {
      return res.status(401).json({
        message: 'Email atau password salah.'
      });
    }

    const user = rows[0];

    if (user.status_akun !== 'AKTIF') {
      return res.status(403).json({
        message: 'Akun sedang nonaktif.'
      });
    }

    // Bandingkan password langsung dengan isi database.
    if (password !== user.password_hash) {
      return res.status(401).json({
        message: 'Email atau password salah.'
      });
    }

    const token = crypto.randomBytes(32).toString('hex');

    sessions.set(token, {
      userId: user.user_id,
      role: user.role,
      createdAt: Date.now()
    });

    return res.json({
      message: 'Login berhasil.',
      token,
      user: {
        user_id: user.user_id,
        userId: user.user_id,
        nama: user.nama,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    console.error('Login error:', err.message);

    return res.status(500).json({
      message: 'Terjadi kesalahan server.'
    });
  }
}

// CEK SESSION
function me(req, res) {
  const token = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : '';

  const session = sessions.get(token);

  if (!session) {
    return res.status(401).json({
      message: 'Silakan login terlebih dahulu.'
    });
  }

  return res.json({
    userId: session.userId,
    role: session.role
  });
}

// MIDDLEWARE LOGIN
function requireAuth(req, res, next) {
  const token = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : '';

  const session = sessions.get(token);

  if (!session) {
    return res.status(401).json({
      message: 'Silakan login terlebih dahulu.'
    });
  }

  req.user = session;
  next();
}

// MIDDLEWARE ADMIN
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({
      message: 'Akses khusus admin.'
    });
  }

  next();
}

module.exports = {
  register,
  login,
  me,
  requireAuth,
  requireAdmin
};
