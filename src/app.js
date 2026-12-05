const express = require("express");
const cors = require("cors");
const path = require("path");
const apiRoutes = require("./routes/routes");
const app = express();

app.use(cors());
app.use(express.json({limit:"1mb"}));
app.use(express.urlencoded({extended:true}));
app.use("/uploads",express.static(path.join(__dirname,"..","uploads")));
app.use("/api",apiRoutes);
app.get(["/","/admin"],(req,res)=>res.sendFile(path.join(__dirname,"..","index.html")));
app.use((err,req,res,next)=>{
  console.error(err);
  res.status(500).json({success:false,message:"Terjadi kesalahan pada server."});
});
app.use((req,res)=>res.status(404).json({success:false,message:"Halaman atau API tidak ditemukan."}));
module.exports=app;
