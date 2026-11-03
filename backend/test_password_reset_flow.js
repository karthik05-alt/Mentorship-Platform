require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function testSuite() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '1234',
    database: process.env.DB_NAME || 'careerbridge'
  });

  console.log("=== STARTING FORGOT & RESET PASSWORD TEST SUITE ===");

  // 1. Test Unregistered email
  console.log("\n[TEST 1] Testing Unregistered Email...");
  const unregRes = await fetch("http://localhost:8081/api/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "nonexistent_user_xyz999@example.com" })
  });
  const unregData = await unregRes.json();
  console.log("Status:", unregRes.status, "Response:", unregData);
  if (unregRes.status === 200 && unregData.message.includes("If an account exists")) {
    console.log("✓ PASS: Generic response returned without account enumeration.");
  } else {
    console.error("✗ FAIL: Expected 200 with generic message.");
  }

  // 2. Find or create a dedicated test student and test mentor
  console.log("\n[TEST 2] Setting up real test accounts...");
  const testStudentEmail = "test.student.pwreset@careerbridge.io";
  const testMentorEmail = "test.mentor.pwreset@careerbridge.io";
  const initialPassword = "InitialPassword123!";

  // Ensure accounts exist in DB
  const initialHash = await bcrypt.hash(initialPassword, 10);
  
  await pool.query(
    "INSERT INTO users (name, email, password, role, created_at) VALUES (?, ?, ?, 'STUDENT', NOW()) ON DUPLICATE KEY UPDATE password = ?",
    ["Test Student", testStudentEmail, initialHash, initialHash]
  );
  await pool.query(
    "INSERT INTO users (name, email, password, role, created_at) VALUES (?, ?, ?, 'MENTOR', NOW()) ON DUPLICATE KEY UPDATE password = ?",
    ["Test Mentor", testMentorEmail, initialHash, initialHash]
  );

  const [studentRows] = await pool.query("SELECT * FROM users WHERE email = ?", [testStudentEmail]);
  const [mentorRows] = await pool.query("SELECT * FROM users WHERE email = ?", [testMentorEmail]);
  console.log(`Created/Verified Test Student (ID: ${studentRows[0].id}) & Test Mentor (ID: ${mentorRows[0].id})`);

  // 3. Request reset for student
  console.log("\n[TEST 3] Requesting reset for Student account...");
  const studForgotRes = await fetch("http://localhost:8081/api/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: testStudentEmail })
  });
  const studForgotData = await studForgotRes.json();
  console.log("Status:", studForgotRes.status, "Response:", studForgotData);

  // Check database password_resets table
  const [studentResets] = await pool.query(
    "SELECT * FROM password_resets WHERE user_id = ? ORDER BY id DESC LIMIT 1",
    [studentRows[0].id]
  );
  console.log("Student DB Reset Record:", studentResets[0]);
  if (studentResets.length > 0 && studentResets[0].token_hash.length === 64) {
    console.log("✓ PASS: Token hash stored securely in MySQL (64 hex characters, SHA-256).");
  } else {
    console.error("✗ FAIL: Token record missing or invalid hash.");
  }

  // Check email notifications table
  const [studEmailNotif] = await pool.query(
    "SELECT * FROM email_notifications WHERE recipient_email = ? ORDER BY id DESC LIMIT 1",
    [testStudentEmail]
  );
  console.log("Email Notification Record:", studEmailNotif[0]);
  if (studEmailNotif.length > 0 && studEmailNotif[0].type === 'PASSWORD_RESET') {
    console.log("✓ PASS: Email attempt recorded with type PASSWORD_RESET.");
  }

  // 4. Request reset for Mentor
  console.log("\n[TEST 4] Requesting reset for Mentor account...");
  const mentorForgotRes = await fetch("http://localhost:8081/api/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: testMentorEmail })
  });
  console.log("Mentor forgot response status:", mentorForgotRes.status);
  const [mentorResets] = await pool.query(
    "SELECT * FROM password_resets WHERE user_id = ? ORDER BY id DESC LIMIT 1",
    [mentorRows[0].id]
  );
  if (mentorResets.length > 0) {
    console.log("✓ PASS: Mentor reset token created and stored successfully.");
  }

  // 5. Test Invalid Token
  console.log("\n[TEST 5] Testing Reset with Invalid Token...");
  const invalidResetRes = await fetch("http://localhost:8081/api/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: "invalid_fake_token_1234567890", newPassword: "NewSecretPassword123!" })
  });
  const invalidResetData = await invalidResetRes.json();
  console.log("Status:", invalidResetRes.status, "Response:", invalidResetData);
  if (invalidResetRes.status === 400) {
    console.log("✓ PASS: Invalid token correctly rejected.");
  } else {
    console.error("✗ FAIL: Expected status 400 for invalid token.");
  }

  // 6. Test Expired Token
  console.log("\n[TEST 6] Testing Reset with Expired Token...");
  const crypto = require('crypto');
  const expiredRawToken = crypto.randomBytes(32).toString('hex');
  const expiredHash = crypto.createHash('sha256').update(expiredRawToken).digest('hex');
  // insert expired 30 minutes ago
  await pool.query(
    "INSERT INTO password_resets (user_id, token_hash, expires_at, created_at) VALUES (?, ?, DATE_SUB(NOW(), INTERVAL 30 MINUTE), DATE_SUB(NOW(), INTERVAL 45 MINUTE))",
    [studentRows[0].id, expiredHash]
  );
  const expiredRes = await fetch("http://localhost:8081/api/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: expiredRawToken, newPassword: "NewPassword123!" })
  });
  const expiredData = await expiredRes.json();
  console.log("Status:", expiredRes.status, "Response:", expiredData);
  if (expiredRes.status === 400 && expiredData.message.includes("expired")) {
    console.log("✓ PASS: Expired token correctly rejected.");
  } else {
    console.error("✗ FAIL: Expected status 400 expired message.");
  }

  // 7. Full Valid Reset Lifecycle: Reset student password, verify login with new password, verify old password fails, verify reuse rejected
  console.log("\n[TEST 7] Testing Full Password Reset Lifecycle with Real Token...");
  const validRawToken = crypto.randomBytes(32).toString('hex');
  const validHash = crypto.createHash('sha256').update(validRawToken).digest('hex');
  await pool.query(
    "INSERT INTO password_resets (user_id, token_hash, expires_at, created_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE), NOW())",
    [studentRows[0].id, validHash]
  );

  const newPasswordToSet = "BrandNewSecurePassword2026!";
  const resetRes = await fetch("http://localhost:8081/api/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: validRawToken, newPassword: newPasswordToSet })
  });
  const resetData = await resetRes.json();
  console.log("Reset status:", resetRes.status, "Response:", resetData);
  if (resetRes.status === 200) {
    console.log("✓ PASS: Reset endpoint succeeded.");
  }

  // 8. Test Single-Use: Attempt reusing the exact same token
  console.log("\n[TEST 8] Testing Token Single-Use / Reuse Prevention...");
  const reuseRes = await fetch("http://localhost:8081/api/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: validRawToken, newPassword: "AnotherPassword456!" })
  });
  const reuseData = await reuseRes.json();
  console.log("Reuse status:", reuseRes.status, "Response:", reuseData);
  if (reuseRes.status === 400 && (reuseData.message.includes("already been used") || reuseData.message.includes("Invalid"))) {
    console.log("✓ PASS: Token reuse prohibited.");
  } else {
    console.error("✗ FAIL: Expected status 400 for token reuse.");
  }

  // 9. Verify New Password Logs In
  console.log("\n[TEST 9] Verifying Login with New Password...");
  const newLoginRes = await fetch("http://localhost:8081/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: testStudentEmail, password: newPasswordToSet, role: "STUDENT" })
  });
  const newLoginData = await newLoginRes.json();
  console.log("New login status:", newLoginRes.status, "User email:", newLoginData.email);
  if (newLoginRes.status === 200 && newLoginData.email === testStudentEmail) {
    console.log("✓ PASS: Login with new password succeeded.");
  } else {
    console.error("✗ FAIL: Login with new password failed.");
  }

  // 10. Verify Old Password Fails
  console.log("\n[TEST 10] Verifying Old Password is Rejected...");
  const oldLoginRes = await fetch("http://localhost:8081/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: testStudentEmail, password: initialPassword, role: "STUDENT" })
  });
  console.log("Old login status:", oldLoginRes.status);
  if (oldLoginRes.status === 401) {
    console.log("✓ PASS: Old password rejected.");
  } else {
    console.error("✗ FAIL: Old password should have returned 401.");
  }

  // 11. Verify Email Sending to real mailbox (careerbridge553@gmail.com)
  console.log("\n[TEST 11] Testing live email delivery to real test address (careerbridge553@gmail.com)...");
  const liveEmailRes = await fetch("http://localhost:8081/api/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "careerbridge553@gmail.com" })
  });
  const liveEmailData = await liveEmailRes.json();
  console.log("Live email test status:", liveEmailRes.status, "Response:", liveEmailData);

  // Check email_notifications table for this email
  const [liveEmailLogs] = await pool.query(
    "SELECT * FROM email_notifications WHERE recipient_email = 'careerbridge553@gmail.com' AND type = 'PASSWORD_RESET' ORDER BY id DESC LIMIT 1"
  );
  if (liveEmailLogs.length > 0) {
    console.log("Live email delivery status in DB:", liveEmailLogs[0].status, "Sent at:", liveEmailLogs[0].sent_at, "Error:", liveEmailLogs[0].error_message);
    if (liveEmailLogs[0].status === 'SENT') {
      console.log("✓ PASS: Real email delivered successfully via Gmail SMTP!");
    } else {
      console.log("Note: Email delivery logged as:", liveEmailLogs[0].status);
    }
  }

  await pool.end();
  console.log("\n=== ALL AUTOMATED TESTS COMPLETED ===");
}

testSuite().catch(err => {
  console.error("Test Suite Error:", err);
  process.exit(1);
});
