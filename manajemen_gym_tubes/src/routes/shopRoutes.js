
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const {
  catalog,
  checkout,
  history,
  uploadProof,
  pendingPayments,
  verifyPayment
} = require('../controllers/shopController');
const {
  requireAuth,
  requireAdmin
} = require('../controllers/authController');

const router = express.Router();
const proofDir = path.join(process.cwd(), 'uploads', 'payment-proofs');

fs.mkdirSync(proofDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, proofDir),
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${require('crypto').randomBytes(8).toString('hex')}${path.extname(file.originalname).toLowerCase()}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Bukti harus berupa JPG, PNG, atau WEBP.'));
    }
    cb(null, true);
  }
});

router.get('/catalog', catalog);
router.post('/checkout', requireAuth, checkout);
router.get('/history', requireAuth, history);
router.post(
  '/:id/proof',
  requireAuth,
  upload.single('bukti'),
  uploadProof
);

router.get('/admin/pending', requireAuth, requireAdmin, pendingPayments);
router.post(
  '/admin/:id/verify',
  requireAuth,
  requireAdmin,
  verifyPayment
);

// File bukti hanya dapat dibuka oleh admin yang sudah login.
router.get('/admin/proof/:filename', requireAuth, requireAdmin, (req, res) => {
  const filename = path.basename(req.params.filename);
  const filePath = path.join(proofDir, filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ message: 'File bukti tidak ditemukan.' });
  }

  res.sendFile(filePath);
});

router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err) {
    return res.status(400).json({
      message: err.message || 'Upload gagal.'
    });
  }
  next();
});

module.exports = router;
