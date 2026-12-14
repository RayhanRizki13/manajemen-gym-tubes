
const express = require('express');
const pool = require('../config/db');

const router = express.Router();

// Paket gym
router.get('/paket', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT paket_id, nama_paket, durasi_hari, harga, deskripsi
       FROM paket_gym
       WHERE status_paket = 'AKTIF'
       ORDER BY harga ASC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil paket gym.' });
  }
});

// Jadwal latihan
router.get('/jadwal', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT jadwal_id, nama_kelas, nama_pelatih, tanggal,
              waktu_mulai, waktu_selesai, kapasitas, status_jadwal
       FROM jadwal_latihan
       ORDER BY tanggal, waktu_mulai`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil jadwal latihan.' });
  }
});

// Membership member
router.get('/membership/:userId', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT m.membership_id, p.nama_paket, m.tanggal_mulai,
              m.tanggal_akhir, m.status_membership
       FROM membership m
       JOIN paket_gym p ON p.paket_id = m.paket_id
       WHERE m.user_id = ?
       ORDER BY m.dibuat_pada DESC`,
      [req.params.userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil membership.' });
  }
});

// Riwayat transaksi member
router.get('/transaksi/:userId', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT transaksi_id, kode_transaksi, tanggal_transaksi,
              total, metode_pembayaran, status_transaksi
       FROM transaksi
       WHERE user_id = ?
       ORDER BY tanggal_transaksi DESC`,
      [req.params.userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil transaksi.' });
  }
});

module.exports = router;
