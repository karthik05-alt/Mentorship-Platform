require('dotenv').config();
const mysql = require('mysql2/promise');
const {
  sendStudentWelcomeEmail,
  sendAdminNewStudentEmail,
  sendMentorAssignmentEmails,
  sendMentorAcceptedEmails
} = require('./services/emailService');

async function resendEmailsForVishnu() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '1234',
    database: process.env.DB_NAME || 'careerbridge'
  });

  console.log("=== CHECKING EMAIL CONFIGURATION ===");
  console.log(`EMAIL_ENABLED: ${process.env.EMAIL_ENABLED}`);
  console.log(`SMTP_HOST: ${process.env.SMTP_HOST}`);
  console.log(`SMTP_PORT: ${process.env.SMTP_PORT}`);
  console.log(`SMTP_USER configured: ${Boolean(process.env.SMTP_USER)}`);
  console.log(`SMTP_PASS configured: ${Boolean(process.env.SMTP_PASS)}`);

  if (String(process.env.EMAIL_ENABLED).toLowerCase() !== 'true') {
    console.error("\n[ERROR] EMAIL_ENABLED is currently 'false' in .env. Please set EMAIL_ENABLED=true and provide SMTP_USER and SMTP_PASS (Gmail App Password).");
    await pool.end();
    return;
  }

  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.error("\n[ERROR] SMTP_USER or SMTP_PASS is missing in .env.");
    await pool.end();
    return;
  }

  // 1. Fetch Student user and profile (defaults to Rajasekar)
  const targetEmail = process.argv[2] || 'k12947821@gmail.com';
  const [users] = await pool.query("SELECT id, name, email FROM users WHERE email = ?", [targetEmail]);
  if (users.length === 0) {
    console.error(`Student with email ${targetEmail} not found in database.`);
    await pool.end();
    return;
  }
  const studentUser = users[0];

  const [profiles] = await pool.query(
    "SELECT id, primary_career_domain, primary_career_goal FROM student_profiles WHERE user_id = ?",
    [studentUser.id]
  );
  if (profiles.length > 0) {
    studentUser.domain = profiles[0].primary_career_domain;
    studentUser.careerGoal = profiles[0].primary_career_goal;
    const [skills] = await pool.query("SELECT skill FROM student_primary_skills WHERE student_profile_id = ?", [profiles[0].id]);
    studentUser.skills = skills.map(s => s.skill);
  }

  // 2. Fetch Admin user
  let [admins] = await pool.query("SELECT id, name, email FROM users WHERE role = 'ADMIN' LIMIT 1");
  const adminUser = admins[0] || { id: 51, name: "Admin", email: process.env.ADMIN_EMAIL || "admin@careerbridge.io" };

  // 3. Fetch Mentor
  const [mentorships] = await pool.query(
    "SELECT mentor_id FROM mentorships WHERE student_id = ? ORDER BY id DESC LIMIT 1",
    [profiles[0].id]
  );
  let mentorUser = null;
  if (mentorships.length > 0) {
    const [mProfiles] = await pool.query(
      "SELECT m.id, u.id as user_id, u.name, u.email FROM mentor_profiles m JOIN users u ON m.user_id = u.id WHERE m.id = ?",
      [mentorships[0].mentor_id]
    );
    if (mProfiles.length > 0) {
      mentorUser = { id: mProfiles[0].user_id, name: mProfiles[0].name, email: mProfiles[0].email };
    }
  }

  console.log("\nAttempting to send real emails...");

  // A. Admin New Student Email
  console.log("\n1. Sending Admin New Student Registration Email...");
  const adminRes = await sendAdminNewStudentEmail(pool, adminUser, studentUser, new Date().toLocaleString());
  console.log("Admin email result:", adminRes);

  // B. Student Welcome Email
  console.log("\n2. Sending Student Welcome Email to", studentUser.email);
  const welcomeRes = await sendStudentWelcomeEmail(pool, studentUser);
  console.log("Welcome email result:", welcomeRes);

  if (mentorUser) {
    // C. Mentor Assignment Email
    console.log("\n3. Sending Mentor Assignment Email to", mentorUser.email);
    const assignRes = await sendMentorAssignmentEmails({ pool, studentUser, mentorUser });
    console.log("Mentor Assignment email result:", assignRes);

    // D. Mentor Accepted Email
    console.log("\n4. Sending Mentor Accepted Email to", studentUser.email);
    const acceptedRes = await sendMentorAcceptedEmails({ pool, studentUser, mentorUser });
    console.log("Mentor Accepted email result:", acceptedRes);
  }

  await pool.end();
  console.log("\n=== FINISHED SENDING EMAILS ===");
}

resendEmailsForVishnu().catch(console.error);
