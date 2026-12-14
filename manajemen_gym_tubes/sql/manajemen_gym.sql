CREATE DATABASE IF NOT EXISTS manajemen_gym CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE manajemen_gym;
SET FOREIGN_KEY_CHECKS=0;
DROP TABLE IF EXISTS detail_transaksi;
DROP TABLE IF EXISTS transaksi;
DROP TABLE IF EXISTS pendaftaran_jadwal;
DROP TABLE IF EXISTS membership;
DROP TABLE IF EXISTS jadwal_latihan;
DROP TABLE IF EXISTS paket_gym;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS=1;

CREATE TABLE users (
 user_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 nama VARCHAR(100) NOT NULL,
 email VARCHAR(150) NOT NULL UNIQUE,
 password_hash VARCHAR(255) NOT NULL,
 no_telepon VARCHAR(20), alamat VARCHAR(255),
 role ENUM('MEMBER','ADMIN') NOT NULL DEFAULT 'MEMBER',
 status_akun ENUM('AKTIF','NONAKTIF') NOT NULL DEFAULT 'AKTIF',
 dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE paket_gym (
 paket_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 nama_paket VARCHAR(100) NOT NULL, durasi_hari SMALLINT UNSIGNED NOT NULL,
 harga DECIMAL(12,2) UNSIGNED NOT NULL, deskripsi VARCHAR(255),
 status_paket ENUM('AKTIF','NONAKTIF') NOT NULL DEFAULT 'AKTIF'
);
CREATE TABLE membership (
 membership_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 user_id INT UNSIGNED NOT NULL, paket_id INT UNSIGNED NOT NULL,
 tanggal_mulai DATE NOT NULL, tanggal_akhir DATE NOT NULL,
 status_membership ENUM('MENUNGGU','AKTIF','KEDALUWARSA','DIBATALKAN') DEFAULT 'MENUNGGU',
 dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (user_id) REFERENCES users(user_id),
 FOREIGN KEY (paket_id) REFERENCES paket_gym(paket_id)
);
CREATE TABLE jadwal_latihan (
 jadwal_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 nama_kelas VARCHAR(100) NOT NULL, nama_pelatih VARCHAR(100) NOT NULL,
 tanggal DATE NOT NULL, waktu_mulai TIME NOT NULL, waktu_selesai TIME NOT NULL,
 kapasitas SMALLINT UNSIGNED NOT NULL DEFAULT 10,
 status_jadwal ENUM('TERSEDIA','PENUH','DIBATALKAN') DEFAULT 'TERSEDIA'
);
CREATE TABLE pendaftaran_jadwal (
 pendaftaran_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 user_id INT UNSIGNED NOT NULL, jadwal_id INT UNSIGNED NOT NULL,
 tanggal_daftar TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 status_pendaftaran ENUM('TERDAFTAR','BATAL','HADIR','TIDAK_HADIR') DEFAULT 'TERDAFTAR',
 UNIQUE KEY uq_user_jadwal (user_id,jadwal_id),
 FOREIGN KEY (user_id) REFERENCES users(user_id),
 FOREIGN KEY (jadwal_id) REFERENCES jadwal_latihan(jadwal_id)
);
CREATE TABLE transaksi (
 transaksi_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 kode_transaksi VARCHAR(30) NOT NULL UNIQUE, user_id INT UNSIGNED NOT NULL,
 tanggal_transaksi TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 total DECIMAL(12,2) UNSIGNED NOT NULL DEFAULT 0,
 metode_pembayaran ENUM('TRANSFER','TUNAI','QRIS') DEFAULT 'TRANSFER',
 status_transaksi ENUM('MENUNGGU','BERHASIL','GAGAL','DIBATALKAN') DEFAULT 'MENUNGGU',
 FOREIGN KEY (user_id) REFERENCES users(user_id)
);
CREATE TABLE detail_transaksi (
 detail_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 transaksi_id INT UNSIGNED NOT NULL, membership_id INT UNSIGNED NOT NULL,
 harga_satuan DECIMAL(12,2) UNSIGNED NOT NULL, quantity SMALLINT UNSIGNED NOT NULL DEFAULT 1,
 subtotal DECIMAL(12,2) UNSIGNED NOT NULL,
 UNIQUE KEY uq_transaksi_membership (transaksi_id,membership_id),
 FOREIGN KEY (transaksi_id) REFERENCES transaksi(transaksi_id),
 FOREIGN KEY (membership_id) REFERENCES membership(membership_id)
);

-- Password hash bcrypt demo; setelah setup bisa buat akun baru dengan hash bcrypt.
INSERT INTO users (nama,email,password_hash,no_telepon,alamat,role) VALUES
('Admin Gym','admin@gym.test','$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy','081200000001','Bandung','ADMIN'),
('Member Satu','member1@gym.test','$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy','081200000002','Bandung','MEMBER'),
('Member Dua','member2@gym.test','$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy','081200000003','Cimahi','MEMBER'),
('Member Tiga','member3@gym.test','$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy','081200000004','Sumedang','MEMBER'),
('Member Empat','member4@gym.test','$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy','081200000005','Garut','MEMBER');

INSERT INTO paket_gym (nama_paket,durasi_hari,harga,deskripsi) VALUES
('Harian',1,30000,'Akses gym satu hari'),('Mingguan',7,100000,'Akses gym tujuh hari'),
('Bulanan',30,250000,'Akses gym tiga puluh hari'),('Triwulan',90,650000,'Akses gym sembilan puluh hari'),
('Tahunan',365,2400000,'Akses gym satu tahun');

INSERT INTO membership (user_id,paket_id,tanggal_mulai,tanggal_akhir,status_membership) VALUES
(2,3,'2026-10-01','2026-10-31','AKTIF'),(3,2,'2026-10-05','2026-10-11','KEDALUWARSA'),
(4,4,'2026-10-10','2027-01-08','AKTIF'),(5,1,'2026-10-18','2026-10-18','AKTIF'),
(2,5,'2026-10-20','2027-10-20','MENUNGGU');

INSERT INTO jadwal_latihan (nama_kelas,nama_pelatih,tanggal,waktu_mulai,waktu_selesai,kapasitas) VALUES
('Yoga','Dina','2026-10-27','08:00:00','09:00:00',15),
('Strength Training','Bima','2026-10-27','10:00:00','11:00:00',12),
('Cardio','Raka','2026-10-28','09:00:00','10:00:00',20),
('Pilates','Sari','2026-10-29','13:00:00','14:00:00',10),
('HIIT','Andi','2026-10-30','16:00:00','17:00:00',8);

INSERT INTO pendaftaran_jadwal (user_id,jadwal_id) VALUES (2,1),(3,2),(4,3),(5,4),(2,5);
INSERT INTO transaksi (kode_transaksi,user_id,total,metode_pembayaran,status_transaksi) VALUES
('GYM-202610-0001',2,250000,'TRANSFER','BERHASIL'),
('GYM-202610-0002',3,100000,'QRIS','BERHASIL'),
('GYM-202610-0003',4,650000,'TRANSFER','BERHASIL'),
('GYM-202610-0004',5,30000,'TUNAI','BERHASIL'),
('GYM-202610-0005',2,2400000,'TRANSFER','MENUNGGU');
INSERT INTO detail_transaksi (transaksi_id,membership_id,harga_satuan,quantity,subtotal) VALUES
(1,1,250000,1,250000),(2,2,100000,1,100000),(3,3,650000,1,650000),
(4,4,30000,1,30000),(5,5,2400000,1,2400000);
