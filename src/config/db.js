const mysql=require("mysql2/promise");
require("dotenv").config();

const config={
  host:process.env.DB_HOST||"127.0.0.1",
  port:Number(process.env.DB_PORT)||3306,
  user:process.env.DB_USER||"root",
  password:process.env.DB_PASSWORD||""
};
const dbName=process.env.DB_NAME||"db_kostara";
async function initDatabase(){
  if(!/^[a-zA-Z0-9_]+$/.test(dbName))throw new Error("Nama database tidak valid.");
  const connection=await mysql.createConnection(config);
  try{
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    console.log(`Database ${dbName} siap digunakan!`);
  }finally{await connection.end();}
}
const db=mysql.createPool({...config,database:dbName,waitForConnections:true,connectionLimit:10,queueLimit:0});
module.exports=db;
module.exports.initDatabase=initDatabase;
