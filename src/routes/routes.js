const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const db = require("../config/db");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) throw new Error("JWT_SECRET belum diatur di file .env");

function authenticateToken(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({success:false,message:"Silakan login terlebih dahulu."});
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { return res.status(401).json({success:false,message:"Sesi login tidak valid atau sudah berakhir."}); }
}
function adminOnly(req,res,next){
  if(req.user?.role!=="admin") return res.status(403).json({success:false,message:"Akses khusus admin."});
  next();
}
const uploadDir=path.join(__dirname,"../../uploads/properties");
fs.mkdirSync(uploadDir,{recursive:true});
const storage=multer.diskStorage({
  destination:(req,file,cb)=>cb(null,uploadDir),
  filename:(req,file,cb)=>cb(null,crypto.randomUUID()+path.extname(file.originalname).toLowerCase())
});
const upload=multer({
  storage,
  limits:{fileSize:5*1024*1024},
  fileFilter:(req,file,cb)=>{
    const allowed=["image/jpeg","image/png","image/webp"];
    cb(allowed.includes(file.mimetype)?null:new Error("Foto harus JPG, PNG, atau WEBP."),allowed.includes(file.mimetype));
  }
});
function uploadError(err,req,res,next){
  if(err instanceof multer.MulterError) return res.status(400).json({success:false,message:err.code==="LIMIT_FILE_SIZE"?"Ukuran foto maksimal 5 MB.":"Upload foto gagal."});
  if(err) return res.status(400).json({success:false,message:err.message});
  next();
}

router.get("/health",async(req,res)=>{
  try{await db.query("SELECT 1");res.json({success:true,message:"API dan database KOSTARA aktif."});}
  catch(e){res.status(500).json({success:false,message:"Database tidak dapat diakses."});}
});

router.post("/register",async(req,res)=>{
  try{
    const {name,email,password}=req.body||{};
    if(!name||!email||!password||String(password).length<6)
      return res.status(400).json({success:false,message:"Nama, email, dan password minimal 6 karakter wajib diisi."});
    const normalized=String(email).trim().toLowerCase();
    if(normalized===String(process.env.ADMIN_EMAIL||"admin@kostara.id").toLowerCase())
      return res.status(403).json({success:false,message:"Email tersebut khusus untuk akun admin."});
    const [exists]=await db.query("SELECT id FROM users WHERE email=?",[normalized]);
    if(exists.length)return res.status(409).json({success:false,message:"Email sudah terdaftar."});
    const hash=await bcrypt.hash(password,12);
    const [result]=await db.query("INSERT INTO users (name,email,password,role) VALUES (?,?,?,'user')",[String(name).trim(),normalized,hash]);
    res.status(201).json({success:true,message:"Pendaftaran berhasil.",data:{id:result.insertId,name,email:normalized,role:"user"}});
  }catch(e){console.error(e);res.status(500).json({success:false,message:"Gagal membuat akun."});}
});
router.post("/login",async(req,res)=>{
  try{
    const email=String(req.body?.email||"").trim().toLowerCase();
    const password=String(req.body?.password||"");
    const [rows]=await db.query("SELECT id,name,email,password,role FROM users WHERE email=? LIMIT 1",[email]);
    if(!rows.length||!(await bcrypt.compare(password,rows[0].password)))
      return res.status(401).json({success:false,message:"Email atau password salah."});
    const user=rows[0];
    const token=jwt.sign({id:user.id,email:user.email,role:user.role},JWT_SECRET,{expiresIn:"1d"});
    res.json({success:true,token,user:{id:user.id,name:user.name,email:user.email,role:user.role}});
  }catch(e){console.error(e);res.status(500).json({success:false,message:"Login gagal."});}
});
router.get("/profile",authenticateToken,async(req,res)=>{
  try{
    const [rows]=await db.query("SELECT id,name,email,role,created_at FROM users WHERE id=?",[req.user.id]);
    if(!rows.length)return res.status(404).json({success:false,message:"Pengguna tidak ditemukan."});
    res.json({success:true,data:rows[0]});
  }catch(e){res.status(500).json({success:false,message:"Gagal memuat profil."});}
});

router.get("/properties",async(req,res)=>{
  try{
    const {city,type,search,minPrice,maxPrice}=req.query;
    let sql="SELECT * FROM properties WHERE 1=1";
    const args=[];
    if(city){sql+=" AND city LIKE ?";args.push(`%${city}%`);}
    if(type){sql+=" AND type=?";args.push(type);}
    if(search){sql+=" AND (name LIKE ? OR address LIKE ? OR city LIKE ?)";args.push(`%${search}%`,`%${search}%`,`%${search}%`);}
    if(minPrice){sql+=" AND price>=?";args.push(Number(minPrice));}
    if(maxPrice){sql+=" AND price<=?";args.push(Number(maxPrice));}
    sql+=" ORDER BY created_at DESC, id DESC";
    const [rows]=await db.query(sql,args);
    res.json({success:true,data:rows});
  }catch(e){console.error(e);res.status(500).json({success:false,message:"Gagal mengambil katalog kos."});}
});
router.get("/properties/:id",async(req,res)=>{
  try{const [rows]=await db.query("SELECT * FROM properties WHERE id=?",[req.params.id]);if(!rows.length)return res.status(404).json({success:false,message:"Kos tidak ditemukan."});res.json({success:true,data:rows[0]});}
  catch(e){res.status(500).json({success:false,message:"Gagal mengambil detail kos."});}
});
router.get("/admin/properties",authenticateToken,adminOnly,async(req,res)=>{
  try{const [rows]=await db.query("SELECT * FROM properties ORDER BY id DESC");res.json({success:true,data:rows});}
  catch(e){res.status(500).json({success:false,message:"Gagal mengambil katalog admin."});}
});
router.post("/properties",authenticateToken,adminOnly,upload.single("image"),uploadError,async(req,res)=>{
  try{
    const {name,address,city,price,description,facilities,type,available_rooms}=req.body;
    if(!name||!address||!price||!req.file)return res.status(400).json({success:false,message:"Nama, alamat, harga, dan foto wajib diisi."});
    const image="/uploads/properties/"+req.file.filename;
    const [result]=await db.query(
      "INSERT INTO properties (name,address,city,price,description,image,facilities,type,available_rooms,owner_id) VALUES (?,?,?,?,?,?,?,?,?,?)",
      [name.trim(),address.trim(),city||"Palu",Number(price),description||"",image,facilities||"",type||"Campur",Number(available_rooms||0),req.user.id]
    );
    res.status(201).json({success:true,message:"Kos berhasil ditambahkan.",data:{id:result.insertId,image}});
  }catch(e){console.error(e);res.status(500).json({success:false,message:"Gagal menambahkan kos."});}
});
router.put("/properties/:id",authenticateToken,adminOnly,upload.single("image"),uploadError,async(req,res)=>{
  try{
    const [rows]=await db.query("SELECT image FROM properties WHERE id=?",[req.params.id]);
    if(!rows.length)return res.status(404).json({success:false,message:"Kos tidak ditemukan."});
    const {name,address,city,price,description,facilities,type,available_rooms}=req.body;
    const image=req.file?"/uploads/properties/"+req.file.filename:rows[0].image;
    await db.query(
      "UPDATE properties SET name=?,address=?,city=?,price=?,description=?,image=?,facilities=?,type=?,available_rooms=? WHERE id=?",
      [name,address,city||"Palu",Number(price),description||"",image,facilities||"",type||"Campur",Number(available_rooms||0),req.params.id]
    );
    res.json({success:true,message:"Kos berhasil diperbarui.",data:{image}});
  }catch(e){console.error(e);res.status(500).json({success:false,message:"Gagal memperbarui kos."});}
});
router.delete("/properties/:id",authenticateToken,adminOnly,async(req,res)=>{
  try{
    const [rows]=await db.query("SELECT id FROM properties WHERE id=?",[req.params.id]);
    if(!rows.length)return res.status(404).json({success:false,message:"Kos tidak ditemukan."});
    await db.query("DELETE FROM properties WHERE id=?",[req.params.id]);
    res.json({success:true,message:"Kos berhasil dihapus."});
  }catch(e){
    if(e.code==="ER_ROW_IS_REFERENCED_2")return res.status(409).json({success:false,message:"Kos tidak dapat dihapus karena sudah memiliki riwayat booking."});
    console.error(e);res.status(500).json({success:false,message:"Gagal menghapus kos."});
  }
});

router.post("/bookings",authenticateToken,async(req,res)=>{
  if(req.user?.role!=="user")return res.status(403).json({success:false,message:"Hanya akun pelanggan yang dapat mengajukan booking."});
  const {property_id,check_in,duration_months}=req.body||{};
  const duration=Number(duration_months||1);
  if(!property_id||!check_in||!Number.isInteger(duration)||duration<1||duration>24)
    return res.status(400).json({success:false,message:"Properti, tanggal masuk, dan durasi 1–24 bulan wajib diisi."});
  const connection=await db.getConnection();
  try{
    await connection.beginTransaction();
    const [props]=await connection.query("SELECT id,price,available_rooms FROM properties WHERE id=? FOR UPDATE",[property_id]);
    if(!props.length){await connection.rollback();return res.status(404).json({success:false,message:"Kos tidak ditemukan."});}
    if(Number(props[0].available_rooms)<1){await connection.rollback();return res.status(409).json({success:false,message:"Kamar kos sudah penuh."});}
    const total=Number(props[0].price)*duration;
    const [result]=await connection.query("INSERT INTO bookings (user_id,property_id,check_in,duration_months,total_price,status) VALUES (?,?,?,?,?,'pending')",[req.user.id,property_id,check_in,duration,total]);
    await connection.query("UPDATE properties SET available_rooms=available_rooms-1 WHERE id=?",[property_id]);
    await connection.commit();
    res.status(201).json({success:true,message:"Permintaan booking berhasil dikirim.",data:{id:result.insertId,total_price:total,status:"pending"}});
  }catch(e){await connection.rollback();console.error(e);res.status(500).json({success:false,message:"Gagal membuat booking."});}
  finally{connection.release();}
});
router.get("/bookings/my",authenticateToken,async(req,res)=>{
  try{
    const [rows]=await db.query(`SELECT b.*,p.name AS property_name,p.image AS property_image,p.address
      FROM bookings b JOIN properties p ON p.id=b.property_id
      WHERE b.user_id=? ORDER BY b.created_at DESC`,[req.user.id]);
    res.json({success:true,data:rows});
  }catch(e){res.status(500).json({success:false,message:"Gagal mengambil booking."});}
});
router.put("/bookings/:id/cancel",authenticateToken,async(req,res)=>{
  const connection=await db.getConnection();
  try{
    await connection.beginTransaction();
    const [rows]=await connection.query("SELECT * FROM bookings WHERE id=? AND user_id=? FOR UPDATE",[req.params.id,req.user.id]);
    if(!rows.length){await connection.rollback();return res.status(404).json({success:false,message:"Booking tidak ditemukan."});}
    if(rows[0].status!=="pending"){await connection.rollback();return res.status(400).json({success:false,message:"Hanya booking menunggu yang dapat dibatalkan."});}
    await connection.query("UPDATE bookings SET status='cancelled' WHERE id=?",[req.params.id]);
    await connection.query("UPDATE properties SET available_rooms=available_rooms+1 WHERE id=?",[rows[0].property_id]);
    await connection.commit();res.json({success:true,message:"Booking dibatalkan."});
  }catch(e){await connection.rollback();res.status(500).json({success:false,message:"Gagal membatalkan booking."});}
  finally{connection.release();}
});
router.get("/admin/bookings",authenticateToken,adminOnly,async(req,res)=>{
  try{
    const [rows]=await db.query(`SELECT b.*,u.name AS user_name,u.email AS user_email,
      p.name AS property_name,p.address AS property_address
      FROM bookings b JOIN users u ON u.id=b.user_id JOIN properties p ON p.id=b.property_id
      ORDER BY b.created_at DESC`);
    res.json({success:true,data:rows});
  }catch(e){res.status(500).json({success:false,message:"Gagal mengambil data booking."});}
});
router.put("/admin/bookings/:id/status",authenticateToken,adminOnly,async(req,res)=>{
  const status=req.body?.status;
  if(!["approved","rejected"].includes(status))return res.status(400).json({success:false,message:"Status hanya boleh approved atau rejected."});
  const connection=await db.getConnection();
  try{
    await connection.beginTransaction();
    const [rows]=await connection.query("SELECT * FROM bookings WHERE id=? FOR UPDATE",[req.params.id]);
    if(!rows.length){await connection.rollback();return res.status(404).json({success:false,message:"Booking tidak ditemukan."});}
    if(rows[0].status!=="pending"){await connection.rollback();return res.status(400).json({success:false,message:"Booking sudah diproses."});}
    await connection.query("UPDATE bookings SET status=? WHERE id=?",[status,req.params.id]);
    if(status==="rejected")await connection.query("UPDATE properties SET available_rooms=available_rooms+1 WHERE id=?",[rows[0].property_id]);
    await connection.commit();res.json({success:true,message:"Status booking diperbarui."});
  }catch(e){await connection.rollback();res.status(500).json({success:false,message:"Gagal memperbarui status booking."});}
  finally{connection.release();}
});
router.get("/admin/dashboard",authenticateToken,adminOnly,async(req,res)=>{
  try{
    const [[u]] = await db.query("SELECT COUNT(*) AS total_users FROM users WHERE role='user'");
    const [[p]] = await db.query("SELECT COUNT(*) AS total_properties FROM properties");
    const [[b]] = await db.query("SELECT COUNT(*) AS total_bookings FROM bookings");
    const [[pending]] = await db.query("SELECT COUNT(*) AS pending_bookings FROM bookings WHERE status='pending'");
    res.json({success:true,data:{...u,...p,...b,...pending}});
  }catch(e){res.status(500).json({success:false,message:"Gagal memuat ringkasan admin."});}
});

module.exports=router;
