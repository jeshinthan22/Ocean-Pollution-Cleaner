
require("dotenv").config();

const mysql = require("mysql2/promise");

const db = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "ocean_game",
  waitForConnections: true,
  connectionLimit: 10
});

async function testConnection() {
  try {
    const [rows] = await db.query(
      "SELECT DATABASE() AS database_name"
    );

    console.log("MySQL Connected Successfully!");
    console.log("Database:", rows[0].database_name);

  } catch (error) {
    console.error("MYSQL ERROR CODE:", error.code);
    console.error("MYSQL ERROR MESSAGE:", error.message);
  }
}

testConnection();

module.exports = db;
