const mysql = require('mysql2/promise');
require('dotenv').config();

async function runMigration() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '1234',
    database: process.env.DB_NAME || 'careerbridge'
  });

  console.log('[MIGRATION] Connected to careerbridge database.');

  // 1. Check and add columns to `sessions` table
  const [sessionCols] = await conn.query('DESCRIBE sessions');
  const sessionFields = sessionCols.map(c => c.Field);
  console.log('[MIGRATION] Existing sessions columns:', sessionFields);

  if (!sessionFields.includes('session_type')) {
    console.log('[MIGRATION] Adding session_type to sessions...');
    await conn.query(`ALTER TABLE sessions ADD COLUMN session_type VARCHAR(100) NOT NULL DEFAULT 'General Mentoring Session'`);
    console.log('[MIGRATION] Added session_type.');
  }

  if (!sessionFields.includes('completion_notes')) {
    console.log('[MIGRATION] Adding completion_notes to sessions...');
    await conn.query(`ALTER TABLE sessions ADD COLUMN completion_notes TEXT NULL`);
    console.log('[MIGRATION] Added completion_notes.');
  }

  // 2. Create `mentor_change_requests` table
  console.log('[MIGRATION] Creating mentor_change_requests table if not exists...');
  await conn.query(`
    CREATE TABLE IF NOT EXISTS mentor_change_requests (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      student_id BIGINT NOT NULL,
      current_mentor_id BIGINT NOT NULL,
      reason_category VARCHAR(255) NOT NULL,
      student_explanation TEXT NOT NULL,
      status ENUM('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'COMPLETED') NOT NULL DEFAULT 'PENDING',
      admin_remarks TEXT NULL,
      requested_timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      reviewed_timestamp TIMESTAMP NULL DEFAULT NULL,
      reviewed_by_admin_id BIGINT NULL,
      new_mentor_id BIGINT NULL,
      INDEX idx_mcr_student (student_id),
      INDEX idx_mcr_mentor (current_mentor_id),
      INDEX idx_mcr_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  console.log('[MIGRATION] mentor_change_requests table confirmed.');

  // 3. Check mock_interviews columns for report_status or verification
  const [mockCols] = await conn.query('DESCRIBE mock_interviews');
  const mockFields = mockCols.map(c => c.Field);
  console.log('[MIGRATION] Existing mock_interviews columns:', mockFields);

  if (!mockFields.includes('report_status')) {
    console.log('[MIGRATION] Adding report_status to mock_interviews...');
    await conn.query(`ALTER TABLE mock_interviews ADD COLUMN report_status VARCHAR(50) NOT NULL DEFAULT 'NOT_STARTED'`);
    console.log('[MIGRATION] Added report_status.');
  }

  await conn.end();
  console.log('[MIGRATION] Migration finished successfully.');
}

runMigration().catch(err => {
  console.error('[MIGRATION ERROR]', err);
  process.exit(1);
});
