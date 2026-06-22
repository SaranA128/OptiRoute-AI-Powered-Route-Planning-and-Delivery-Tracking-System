const mysql = require('mysql2/promise');
require('dotenv').config();

// Create connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT, 10) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionLimit: 10
});

// Verify connectivity on initialization
pool.getConnection()
  .then(connection => {
    console.log('MySQL connected');
    connection.release();
  })
  .catch(err => {
    console.error(`MySQL error: ${err.message}`);
  });

module.exports = pool;
