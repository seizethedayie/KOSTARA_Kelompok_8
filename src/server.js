require("dotenv").config();
const bcrypt=require("bcryptjs");
const app=require("./app");
const db=require("./config/db");

const PORT=process.env.PORT||3000;

async function ensureAdmin(){
  const email=String(process.env.ADMIN_EMAIL||"admin@kostara.id").trim().toLowerCase();
  const password=String(process.env.ADMIN_PASSWORD||"");
  if(!password)throw new Error("ADMIN_PASSWORD belum diatur di .env");
  const hash=await bcrypt.hash(password,12);
  const [rows]=await db.query("SELECT id FROM users WHERE email=?",[email]);
  if(rows.length){
    await db.query("UPDATE users SET name='Administrator KOSTARA',password=?,role='admin' WHERE id=?",[hash,rows[0].id]);
  }else{
    await db.query("INSERT INTO users (name,email,password,role) VALUES (?,?,?,'admin')",["Administrator KOSTARA",email,hash]);
  }
  console.log(`Akun admin siap: ${email}`);
}
async function startServer(){
  try{
    await db.initDatabase();
    await db.query("SELECT 1");
    await ensureAdmin();
    console.log("Koneksi database berhasil!");
    app.listen(PORT,()=>console.log(`KOSTARA berjalan di http://localhost:${PORT}`));
  }catch(error){
    console.error("Gagal menjalankan server:",error.message);
    process.exit(1);
  }
}
startServer();
