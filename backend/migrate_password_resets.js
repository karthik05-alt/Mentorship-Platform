require('dotenv').config();
const mysql = require('mysql2/promise');

async function migrate() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '1234',
    database: process.env.DB_NAME || 'careerbridge',
  });

  console.log('[MIGRATION] Checking password_resets table...');

  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_resets (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      user_id BIGINT NOT NULL,
      token_hash VARCHAR(64) NOT NULL,
      expires_at DATETIME NOT NULL,
      used_at DATETIME NULL,
      created_at DATETIME NULL,
      INDEX idx_user_id (user_id),
      INDEX idx_token_hash (token_hash),
      CONSTRAINT fk_password_resets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8;
  `);

  const [cols] = await pool.query('DESCRIBE password_resets');
  console.log('[MIGRATION] password_resets schema verified:');
  console.table(cols);

  await pool.end();
  console.log('[MIGRATION] Migration completed successfully.');
}

migrate().catch(err => {
  console.error('[MIGRATION ERROR]', err);
  process.exit(1);
});
