class Transaksi {
 constructor({transaksi_id=null,kode_transaksi,user_id,total=0,metode_pembayaran='TRANSFER',status_transaksi='MENUNGGU'}) {
  this.transaksiId=transaksi_id; this.kodeTransaksi=kode_transaksi; this.userId=user_id; this.total=total; this.metodePembayaran=metode_pembayaran; this.statusTransaksi=status_transaksi;
 }
 hitungTotal(items){return items.reduce((sum,item)=>sum+Number(item.hargaSatuan)*Number(item.quantity),0);}
 isSuccessful(){return this.statusTransaksi==='BERHASIL';}
}
module.exports=Transaksi;
