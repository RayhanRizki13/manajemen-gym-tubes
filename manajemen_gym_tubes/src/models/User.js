class User {
  #passwordHash;
  constructor({ user_id=null, nama, email, password_hash, no_telepon=null, alamat=null, role='MEMBER', status_akun='AKTIF' }) {
    this.userId=user_id; this.nama=nama; this.email=email; this.#passwordHash=password_hash;
    this.noTelepon=no_telepon; this.alamat=alamat; this.role=role; this.statusAkun=status_akun;
  }
  getPasswordHash(){ return this.#passwordHash; }
  isActive(){ return this.statusAkun==='AKTIF'; }
  isAdmin(){ return this.role==='ADMIN'; }
  toPublicJSON(){ return {userId:this.userId,nama:this.nama,email:this.email,noTelepon:this.noTelepon,alamat:this.alamat,role:this.role,statusAkun:this.statusAkun}; }
}
module.exports=User;
