class PaketGym {
 constructor({paket_id=null,nama_paket,durasi_hari,harga,deskripsi=null,status_paket='AKTIF'}) {
  this.paketId=paket_id; this.namaPaket=nama_paket; this.durasiHari=durasi_hari; this.harga=harga; this.deskripsi=deskripsi; this.statusPaket=status_paket;
 }
 isAvailable(){return this.statusPaket==='AKTIF';}
}
module.exports=PaketGym;
