const mysql = require('mysql2/promise');
require('dotenv').config();

async function migrate() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '1234',
    database: process.env.DB_NAME || 'careerbridge',
    waitForConnections: true,
    connectionLimit: 5
  });

  console.log("Starting safe database migration for CareerBridge communication & interview system...");

  // 1. Update messages table (add reply_to_id)
  try {
    const [cols] = await pool.query("SHOW COLUMNS FROM messages LIKE 'reply_to_id'");
    if (cols.length === 0) {
      await pool.query("ALTER TABLE messages ADD COLUMN reply_to_id BIGINT NULL AFTER message");
      console.log("Added reply_to_id to messages");
    }
  } catch (err) {
    console.error("Error updating messages table:", err.message);
  }

  // 2. Update sessions table
  try {
    await pool.query("ALTER TABLE sessions MODIFY COLUMN status VARCHAR(50) NOT NULL DEFAULT 'PENDING'");
    console.log("Updated sessions.status to VARCHAR(50)");
  } catch (err) {
    console.error("Error modifying sessions.status:", err.message);
  }

  const sessionColsToAdd = [
    { name: 'agenda', def: 'TEXT NULL' },
    { name: 'prep_notes', def: 'TEXT NULL' },
    { name: 'proposed_by_id', def: 'BIGINT NULL' },
    { name: 'proposed_by_role', def: "ENUM('STUDENT','MENTOR') NULL" },
    { name: 'rescheduled_from_id', def: 'BIGINT NULL' },
    { name: 'reschedule_reason', def: 'TEXT NULL' },
    { name: 'created_at', def: 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP' },
    { name: 'updated_at', def: 'DATETIME NULL' }
  ];

  for (const col of sessionColsToAdd) {
    try {
      const [cols] = await pool.query(`SHOW COLUMNS FROM sessions LIKE '${col.name}'`);
      if (cols.length === 0) {
        await pool.query(`ALTER TABLE sessions ADD COLUMN ${col.name} ${col.def}`);
        console.log(`Added ${col.name} to sessions`);
      }
    } catch (err) {
      console.error(`Error adding ${col.name} to sessions:`, err.message);
    }
  }

  // 3. Create session_history table
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS session_history (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        session_id BIGINT NOT NULL,
        action VARCHAR(50) NOT NULL,
        performed_by_id BIGINT NOT NULL,
        performed_by_role VARCHAR(20) NOT NULL,
        previous_date DATETIME NULL,
        new_date DATETIME NULL,
        note TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_session (session_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    console.log("Verified table: session_history");
  } catch (err) {
    console.error("Error creating session_history table:", err.message);
  }

  // 4. Update mock_interviews table
  try {
    await pool.query("ALTER TABLE mock_interviews MODIFY COLUMN status VARCHAR(50) NOT NULL DEFAULT 'INVITED'");
    console.log("Updated mock_interviews.status to VARCHAR(50)");
  } catch (err) {
    console.error("Error modifying mock_interviews.status:", err.message);
  }

  const interviewColsToAdd = [
    { name: 'title', def: 'VARCHAR(255) NULL' },
    { name: 'preparation_instructions', def: 'TEXT NULL' },
    { name: 'invited_by_id', def: 'BIGINT NULL' },
    { name: 'is_published', def: 'TINYINT(1) DEFAULT 0' },
    { name: 'report_data', def: 'LONGTEXT NULL' },
    { name: 'transcript_text', def: 'LONGTEXT NULL' }
  ];

  for (const col of interviewColsToAdd) {
    try {
      const [cols] = await pool.query(`SHOW COLUMNS FROM mock_interviews LIKE '${col.name}'`);
      if (cols.length === 0) {
        await pool.query(`ALTER TABLE mock_interviews ADD COLUMN ${col.name} ${col.def}`);
        console.log(`Added ${col.name} to mock_interviews`);
      }
    } catch (err) {
      console.error(`Error adding ${col.name} to mock_interviews:`, err.message);
    }
  }

  // 5. Create interview_transcripts table
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS interview_transcripts (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        interview_id BIGINT NOT NULL,
        speaker_role ENUM('STUDENT','MENTOR') NOT NULL,
        speaker_name VARCHAR(255) NOT NULL,
        text TEXT NOT NULL,
        timestamp_seconds INT NOT NULL DEFAULT 0,
        confidence FLOAT DEFAULT 1.0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_interview (interview_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    console.log("Verified table: interview_transcripts");
  } catch (err) {
    console.error("Error creating interview_transcripts table:", err.message);
  }

  // 6. Create mentorship_actions table
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS mentorship_actions (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        mentorship_id BIGINT NOT NULL,
        student_id BIGINT NOT NULL,
        mentor_id BIGINT NOT NULL,
        session_id BIGINT NULL,
        interview_id BIGINT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NULL,
        created_by_role ENUM('STUDENT','MENTOR') NOT NULL,
        created_by_id BIGINT NOT NULL,
        assigned_to_role ENUM('STUDENT','MENTOR') NOT NULL DEFAULT 'STUDENT',
        due_date DATE NULL,
        status ENUM('TODO','IN_PROGRESS','COMPLETED') NOT NULL DEFAULT 'TODO',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NULL,
        INDEX idx_mentorship (mentorship_id),
        INDEX idx_student (student_id),
        INDEX idx_mentor (mentor_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    console.log("Verified table: mentorship_actions");
  } catch (err) {
    console.error("Error creating mentorship_actions table:", err.message);
  }

  await pool.end();
  console.log("Migration completed successfully!");
}

migrate().catch(console.error);
