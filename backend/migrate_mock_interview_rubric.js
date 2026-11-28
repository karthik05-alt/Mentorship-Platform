const mysql = require('E:/demo1/Career/backend/node_modules/mysql2/promise');

async function runMigration() {
  for (const db of ['careerbridge', 'careerbridge_qa_test']) {
    try {
      const conn = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: '1234',
        database: db
      });
      console.log(`Checking database: ${db}...`);

      const [cols] = await conn.query("SHOW COLUMNS FROM mock_interviews LIKE 'confidence_score'");
      if (cols.length === 0) {
        await conn.query("ALTER TABLE mock_interviews ADD COLUMN confidence_score INT NOT NULL DEFAULT 0");
        console.log(`[${db}] Added confidence_score column to mock_interviews.`);
      } else {
        console.log(`[${db}] confidence_score column already exists.`);
      }

      await conn.end();
    } catch (err) {
      console.error(`Migration error on ${db}:`, err.message);
    }
  }
}

runMigration();

