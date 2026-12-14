class JadwalLatihan {
 constructor({jadwal_id=null,nama_kelas,nama_pelatih,tanggal,waktu_mulai,waktu_selesai,kapasitas,status_jadwal='TERSEDIA'}) {
  this.jadwalId=jadwal_id; this.namaKelas=nama_kelas; this.namaPelatih=nama_pelatih; this.tanggal=tanggal; this.waktuMulai=waktu_mulai; this.waktuSelesai=waktu_selesai; this.kapasitas=kapasitas; this.statusJadwal=status_jadwal;
 }
 isAvailable(){return this.statusJadwal==='TERSEDIA' && this.kapasitas>0;}
}
module.exports=JadwalLatihan;
