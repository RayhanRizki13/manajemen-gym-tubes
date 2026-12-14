
const crypto = require('crypto');
const pool = require('../config/db');

async function catalog(req, res) {
  try {
    const [paket] = await pool.execute(
      `SELECT paket_id AS id, nama_paket AS nama, deskripsi,
              harga, durasi_hari AS durasi
       FROM paket_gym WHERE status_paket = 'AKTIF'`
    );

    const [merchandise] = await pool.execute(
      `SELECT merchandise_id AS id, nama_merchandise AS nama,
              deskripsi, harga, stok
       FROM merchandise
       WHERE status_merchandise = 'AKTIF' AND stok > 0`
    );

    res.json({ paket, merchandise });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal memuat katalog.' });
  }
}

async function checkout(req, res) {
  const conn = await pool.getConnection();

  try {
    const { jenis_item, referensi_id, quantity, metode_pembayaran } =
      req.body || {};

    const qty = Number(quantity);
    const id = Number(referensi_id);

    if (!['PAKET_GYM', 'MERCHANDISE'].includes(jenis_item) ||
        !Number.isInteger(id) || id < 1 ||
        !Number.isInteger(qty) || qty < 1 || qty > 20 ||
        !['TRANSFER', 'QRIS'].includes(metode_pembayaran)) {
      return res.status(400).json({
        message: 'Data pembelian atau metode pembayaran tidak valid.'
      });
    }

    if (jenis_item === 'PAKET_GYM' && qty !== 1) {
      return res.status(400).json({
        message: 'Satu transaksi paket gym hanya dapat membeli satu paket.'
      });
    }

    await conn.beginTransaction();

    let item;

    if (jenis_item === 'PAKET_GYM') {
      const [rows] = await conn.execute(
        `SELECT paket_id AS id, nama_paket AS nama, harga, durasi_hari
         FROM paket_gym
         WHERE paket_id = ? AND status_paket = 'AKTIF'
         FOR UPDATE`,
        [id]
      );
      item = rows[0];
    } else {
      const [rows] = await conn.execute(
        `SELECT merchandise_id AS id, nama_merchandise AS nama, harga, stok
         FROM merchandise
         WHERE merchandise_id = ? AND status_merchandise = 'AKTIF'
         FOR UPDATE`,
        [id]
      );
      item = rows[0];

      if (item && item.stok < qty) {
        await conn.rollback();
        return res.status(400).json({ message: 'Stok tidak mencukupi.' });
      }
    }

    if (!item) {
      await conn.rollback();
      return res.status(404).json({ message: 'Produk tidak ditemukan.' });
    }

    const total = Number(item.harga) * qty;
    const kode = 'GYM-' + Date.now() + '-' +
      crypto.randomBytes(3).toString('hex').toUpperCase();

    const [result] = await conn.execute(
      `INSERT INTO transaksi
       (kode_transaksi, user_id, total, metode_pembayaran, status_transaksi)
       VALUES (?, ?, ?, ?, 'MENUNGGU')`,
      [kode, req.user.userId, total, metode_pembayaran]
    );

    await conn.execute(
      `INSERT INTO item_transaksi
       (transaksi_id, jenis_item, referensi_id, nama_item,
        harga_satuan, quantity, subtotal)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [result.insertId, jenis_item, id, item.nama, item.harga, qty, total]
    );

    await conn.commit();

    res.status(201).json({
      message: 'Transaksi dibuat. Silakan bayar dan unggah bukti.',
      transaksi_id: result.insertId,
      kode_transaksi: kode,
      total,
      metode_pembayaran
    });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Checkout gagal.' });
  } finally {
    conn.release();
  }
}

async function history(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT t.transaksi_id, t.kode_transaksi, t.tanggal_transaksi,
              t.total, t.metode_pembayaran, t.status_transaksi,
              b.status_verifikasi, b.catatan_admin
       FROM transaksi t
       LEFT JOIN bukti_pembayaran b
         ON b.transaksi_id = t.transaksi_id
       WHERE t.user_id = ?
       ORDER BY t.transaksi_id DESC`,
      [req.user.userId]
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal memuat riwayat.' });
  }
}

async function uploadProof(req, res) {
  try {
    const transactionId = Number(req.params.id);

    const [rows] = await pool.execute(
      `SELECT transaksi_id, status_transaksi
       FROM transaksi
       WHERE transaksi_id = ? AND user_id = ?`,
      [transactionId, req.user.userId]
    );

    if (!rows.length) {
      return res.status(404).json({ message: 'Transaksi tidak ditemukan.' });
    }

    if (rows[0].status_transaksi !== 'MENUNGGU') {
      return res.status(400).json({
        message: 'Transaksi ini tidak lagi menunggu pembayaran.'
      });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Pilih file bukti pembayaran.' });
    }

    await pool.execute(
      `INSERT INTO bukti_pembayaran
       (transaksi_id, nama_file)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE
         nama_file = VALUES(nama_file),
         status_verifikasi = 'MENUNGGU',
         catatan_admin = NULL,
         diverifikasi_oleh = NULL,
         tanggal_upload = CURRENT_TIMESTAMP,
         tanggal_verifikasi = NULL`,
      [transactionId, req.file.filename]
    );

    res.json({ message: 'Bukti pembayaran berhasil dikirim.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menyimpan bukti pembayaran.' });
  }
}

async function pendingPayments(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT t.transaksi_id, t.kode_transaksi, t.total,
              t.metode_pembayaran, t.tanggal_transaksi,
              u.nama, u.email, b.nama_file
       FROM transaksi t
       JOIN users u ON u.user_id = t.user_id
       JOIN bukti_pembayaran b ON b.transaksi_id = t.transaksi_id
       WHERE t.status_transaksi = 'MENUNGGU'
         AND b.status_verifikasi = 'MENUNGGU'
       ORDER BY t.tanggal_transaksi ASC`
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal memuat pembayaran.' });
  }
}

async function verifyPayment(req, res) {
  const conn = await pool.getConnection();

  try {
    const transactionId = Number(req.params.id);
    const { keputusan, catatan } = req.body || {};

    if (!['DITERIMA', 'DITOLAK'].includes(keputusan)) {
      return res.status(400).json({ message: 'Keputusan tidak valid.' });
    }

    await conn.beginTransaction();

    const [rows] = await conn.execute(
      `SELECT t.transaksi_id, t.status_transaksi, t.user_id,
              b.status_verifikasi
       FROM transaksi t
       JOIN bukti_pembayaran b ON b.transaksi_id = t.transaksi_id
       WHERE t.transaksi_id = ? FOR UPDATE`,
      [transactionId]
    );

    if (!rows.length ||
        rows[0].status_transaksi !== 'MENUNGGU' ||
        rows[0].status_verifikasi !== 'MENUNGGU') {
      await conn.rollback();
      return res.status(409).json({
        message: 'Transaksi tidak ditemukan atau sudah diverifikasi.'
      });
    }

    if (keputusan === 'DITOLAK') {
      await conn.execute(
        `UPDATE transaksi SET status_transaksi = 'GAGAL'
         WHERE transaksi_id = ?`,
        [transactionId]
      );

      await conn.execute(
        `UPDATE bukti_pembayaran
         SET status_verifikasi = 'DITOLAK', catatan_admin = ?,
             diverifikasi_oleh = ?, tanggal_verifikasi = NOW()
         WHERE transaksi_id = ?`,
        [catatan || 'Bukti pembayaran ditolak.', req.user.userId, transactionId]
      );

      await conn.commit();
      return res.json({ message: 'Pembayaran ditolak.' });
    }

    const [items] = await conn.execute(
      'SELECT * FROM item_transaksi WHERE transaksi_id = ?',
      [transactionId]
    );

    if (!items.length) {
      await conn.rollback();
      return res.status(400).json({ message: 'Detail transaksi kosong.' });
    }

    for (const item of items) {
      if (item.jenis_item === 'PAKET_GYM') {
        const [packages] = await conn.execute(
          `SELECT durasi_hari FROM paket_gym
           WHERE paket_id = ?`,
          [item.referensi_id]
        );

        if (!packages.length) {
          throw new Error('Paket gym tidak ditemukan.');
        }

        await conn.execute(
          `INSERT INTO membership
           (user_id, paket_id, tanggal_mulai, tanggal_akhir,
            status_membership)
           VALUES (?, ?, CURDATE(),
             DATE_ADD(CURDATE(), INTERVAL ? DAY), 'AKTIF')`,
          [rows[0].user_id, item.referensi_id, packages[0].durasi_hari - 1]
        );
      } else {
        const [updated] = await conn.execute(
          `UPDATE merchandise SET stok = stok - ?
           WHERE merchandise_id = ? AND stok >= ?`,
          [item.quantity, item.referensi_id, item.quantity]
        );

        if (!updated.affectedRows) {
          throw new Error('Stok merchandise tidak mencukupi.');
        }
      }
    }

    await conn.execute(
      `UPDATE transaksi SET status_transaksi = 'BERHASIL'
       WHERE transaksi_id = ?`,
      [transactionId]
    );

    await conn.execute(
      `UPDATE bukti_pembayaran
       SET status_verifikasi = 'DITERIMA', catatan_admin = ?,
           diverifikasi_oleh = ?, tanggal_verifikasi = NOW()
       WHERE transaksi_id = ?`,
      [catatan || 'Pembayaran diterima.', req.user.userId, transactionId]
    );

    await conn.commit();
    res.json({ message: 'Pembayaran disetujui.' });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({
      message: err.message || 'Gagal memverifikasi pembayaran.'
    });
  } finally {
    conn.release();
  }
}

module.exports = {
  catalog, checkout, history, uploadProof,
  pendingPayments, verifyPayment
};
