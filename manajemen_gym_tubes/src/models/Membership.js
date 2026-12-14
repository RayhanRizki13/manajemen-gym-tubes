class Membership {
 constructor({membership_id=null,user_id,paket_id,tanggal_mulai,tanggal_akhir,status_membership='MENUNGGU'}) {
  this.membershipId=membership_id; this.userId=user_id; this.paketId=paket_id; this.tanggalMulai=tanggal_mulai; this.tanggalAkhir=tanggal_akhir; this.statusMembership=status_membership;
 }
 isActive(){return this.statusMembership==='AKTIF';}
}
module.exports=Membership;
