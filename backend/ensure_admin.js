const mysql = require('mysql2/promise');
async function run() {
  const pool = mysql.createPool({ host: 'localhost', user: 'root', password: '1234', database: 'careerbridge' });
  const [existing] = await pool.query("SELECT * FROM users WHERE email = 'admin@careerbridge.io'");
  if (existing.length === 0) {
    const [res] = await pool.query(
      "INSERT INTO users (name, email, password, role, created_at) VALUES (?, ?, ?, ?, NOW())",
      ['Platform Admin', 'admin@careerbridge.io', 'demo1234', 'ADMIN']
    );
    console.log('Inserted admin user with ID:', res.insertId);
  } else {
    console.log('Admin user already exists:', existing[0]);
  }
  process.exit(0);
}
run().catch(console.error);
