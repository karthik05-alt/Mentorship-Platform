const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function runRajasekarWorkflow() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '1234',
    database: process.env.DB_NAME || 'careerbridge'
  });

  const studentEmail = 'k12947821@gmail.com';
  const studentName = 'Rajasekar';
  const rawPassword = 'Default@123';

  console.log("==================================================");
  console.log("STARTING RAJASEKAR REAL WORKFLOW TEST");
  console.log("==================================================");

  // 1. Check if user already exists
  const [existingUser] = await pool.query("SELECT id, name, email, role FROM users WHERE email = ?", [studentEmail]);
  let userId, studentProfileId;

  if (existingUser.length > 0) {
    console.log(`[NOTICE] Account ${studentEmail} already exists: User ID ${existingUser[0].id}. Using existing record.`);
    userId = existingUser[0].id;
    const [existingProf] = await pool.query("SELECT id FROM student_profiles WHERE user_id = ?", [userId]);
    studentProfileId = existingProf[0]?.id;
  } else {
    console.log("1. Registering Rajasekar via real database registration API...");
    const regRes = await fetch("http://localhost:8081/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: studentName,
        email: studentEmail,
        password: rawPassword,
        role: "STUDENT"
      })
    });

    if (!regRes.ok) {
      throw new Error(`Registration failed: ${regRes.status} ${await regRes.text()}`);
    }
    const regData = await regRes.json();
    userId = regData.id;
    console.log(`User created in MySQL with ID: ${userId}`);

    // Create student profile with exact domain, career goal, and skills
    const profRes = await fetch("http://localhost:8081/api/student-profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: userId,
        primaryCareerDomain: "Artificial Intelligence / Machine Learning",
        primaryCareerGoal: "AI Engineer",
        primarySkills: ["Python", "Machine Learning", "SQL", "TensorFlow"],
        skillLevel: "Intermediate",
        college: "College of Engineering",
        degree: "B.Tech",
        department: "Computer Science"
      })
    });

    if (!profRes.ok) {
      throw new Error(`Profile creation failed: ${profRes.status} ${await profRes.text()}`);
    }
    const profData = await profRes.json();
    studentProfileId = profData.studentId || profData.id;
    console.log(`Student profile created with ID: ${studentProfileId}`);

    // Wait for async notification and email dispatch
    await new Promise(r => setTimeout(r, 1500));
  }

  // 2. Verify Registration in MySQL
  console.log("\n2. Verifying Rajasekar in MySQL database...");
  const [dbUser] = await pool.query("SELECT id, name, email, password, role FROM users WHERE id = ?", [userId]);
  const isHashMatch = await bcrypt.compare(rawPassword, dbUser[0].password);
  console.log("User record:", {
    id: dbUser[0].id,
    name: dbUser[0].name,
    email: dbUser[0].email,
    role: dbUser[0].role,
    passwordSecurelyHashed: dbUser[0].password.startsWith('$2'),
    bcryptValidation: isHashMatch ? "PASSED" : "FAILED"
  });

  const [dbProf] = await pool.query("SELECT id, user_id, primary_career_domain, primary_career_goal FROM student_profiles WHERE id = ?", [studentProfileId]);
  const [dbSkills] = await pool.query("SELECT skill FROM student_primary_skills WHERE student_profile_id = ?", [studentProfileId]);
  console.log("Student Profile record:", dbProf[0]);
  console.log("Stored Skills:", dbSkills.map(s => s.skill));

  // 3. Verify Admin website notification
  const [adminNotifs] = await pool.query(
    "SELECT id, user_id, type, title, message, is_read, created_at FROM notifications WHERE type = 'STUDENT_REGISTERED' AND message LIKE ? ORDER BY id DESC LIMIT 1",
    [`%${studentName}%`]
  );
  console.log("\nAdmin Website Notification in MySQL:", adminNotifs[0]);

  // 4. Verify Registration Emails in email_notifications table
  const [regEmails] = await pool.query(
    "SELECT id, recipient_email, type, subject, status, error_message, created_at FROM email_notifications WHERE recipient_email IN (?, 'admin@careerbridge.io') ORDER BY id DESC LIMIT 2",
    [studentEmail]
  );
  console.log("\nRegistration Emails Log in MySQL:");
  console.table(regEmails);

  // 5. Admin Recommendation Engine
  console.log("\n3. Running Recommendation Engine for Rajasekar...");
  const recRes = await fetch(`http://localhost:8081/api/admin/recommendations/${studentProfileId}`, {
    headers: { 'x-user-role': 'ADMIN' }
  });
  if (!recRes.ok) throw new Error(`Recommendation engine failed: ${recRes.status}`);
  const recData = await recRes.json();

  console.log(`Top ${recData.recommendations.length} Recommended Mentors for Rajasekar:`);
  recData.recommendations.forEach((r, idx) => {
    console.log(`\nRank #${idx + 1}: ${r.name} (Mentor ID: ${r.mentorId}) - Match Score: ${r.matchScore}%`);
    console.log(`  Domain: ${r.domain} | Rating: ${r.rating} | Experience: ${r.experience}`);
    console.log(`  Breakdown: Skill: ${r.scoreBreakdown.skillMatch}% | Goal: ${r.scoreBreakdown.goalMatch}% | Domain: ${r.scoreBreakdown.domainMatch}% | Rating: ${r.scoreBreakdown.ratingScore}% | Exp: ${r.scoreBreakdown.experienceScore}%`);
    console.log(`  Matched Skills: ${r.matchedSkills.join(', ') || 'None'}`);
  });

  const firstMentor = recData.recommendations[0];
  console.log(`\nSelected First Recommended Mentor: ${firstMentor.name} (ID: ${firstMentor.mentorId})`);

  // 6. Assign Mentor
  console.log("\n4. Admin assigning first recommended mentor...");
  const assignRes = await fetch("http://localhost:8081/api/admin/mentorships/assign", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-user-role": "ADMIN"
    },
    body: JSON.stringify({
      studentId: studentProfileId,
      mentorId: firstMentor.mentorId
    })
  });
  if (!assignRes.ok) {
    const errText = await assignRes.text();
    console.log("Assignment response error:", errText);
    // If already assigned, fetch existing mentorship
  } else {
    console.log("Assignment API success:", await assignRes.json());
  }

  // Wait for async notification & email
  await new Promise(r => setTimeout(r, 1500));

  const [mentorshipRows] = await pool.query(
    "SELECT * FROM mentorships WHERE student_id = ? AND mentor_id = ? ORDER BY id DESC LIMIT 1",
    [studentProfileId, firstMentor.mentorId]
  );
  const mentorshipRecord = mentorshipRows[0];
  console.log("\nMySQL Mentorship Record after Assignment:", mentorshipRecord);

  // Mentor Profile & User Info
  const [mentorProf] = await pool.query(
    "SELECT m.id, m.user_id, u.name, u.email FROM mentor_profiles m JOIN users u ON m.user_id = u.id WHERE m.id = ?",
    [firstMentor.mentorId]
  );
  const mentorUserId = mentorProf[0].user_id;
  const mentorEmail = mentorProf[0].email;
  const mentorName = mentorProf[0].name;

  // 7. Verify Mentor Website Notification
  const [mentorNotifs] = await pool.query(
    "SELECT id, user_id, type, title, message, is_read, created_at FROM notifications WHERE user_id = ? AND message LIKE ? ORDER BY id DESC LIMIT 1",
    [mentorUserId, `%${studentName}%`]
  );
  console.log("\nMentor Website Notification in MySQL:", mentorNotifs[0]);

  // 8. Verify Mentor Email in email_notifications table
  const [mentorEmailLogs] = await pool.query(
    "SELECT id, recipient_email, type, subject, status, error_message, created_at FROM email_notifications WHERE recipient_email = ? ORDER BY id DESC LIMIT 1",
    [mentorEmail]
  );
  console.log("\nMentor Email Notification Log in MySQL:", mentorEmailLogs[0]);

  // 9. Mentor Acceptance
  console.log(`\n5. Logging in as Mentor (${mentorEmail}) to accept mentorship...`);
  const mentorLoginRes = await fetch("http://localhost:8081/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: mentorEmail, password: rawPassword, role: "MENTOR" })
  });
  if (!mentorLoginRes.ok) throw new Error(`Mentor login failed: ${mentorLoginRes.status}`);
  console.log(`Mentor logged in: ${mentorName}`);

  // Fetch pending requests
  const pendingReqRes = await fetch(`http://localhost:8081/api/mentor/${firstMentor.mentorId}/requests`);
  const pendingReqs = await pendingReqRes.json();
  const rajasekarReq = pendingReqs.find(r => r.mentorship_id === mentorshipRecord.id);
  console.log("Rajasekar pending request found:", rajasekarReq ? "YES" : "NO");

  // Accept request
  console.log("Mentor accepting request...");
  const acceptRes = await fetch(`http://localhost:8081/api/mentor/requests/${mentorshipRecord.id}/respond`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "ACCEPT", mentorId: firstMentor.mentorId })
  });
  console.log("Accept response:", await acceptRes.json());

  // Wait for async notification & email
  await new Promise(r => setTimeout(r, 1500));

  // 10. Verify MySQL Mentorship Status
  const [updatedMentorship] = await pool.query("SELECT * FROM mentorships WHERE id = ?", [mentorshipRecord.id]);
  console.log("\nMySQL Mentorship Record after Acceptance:", updatedMentorship[0]);

  // 11. Verify Student Website Notification
  const [studentNotifs] = await pool.query(
    "SELECT id, user_id, type, title, message, is_read, created_at FROM notifications WHERE user_id = ? AND type = 'MENTOR_ACCEPTED' ORDER BY id DESC LIMIT 1",
    [userId]
  );
  console.log("\nStudent Website Notification after Acceptance in MySQL:", studentNotifs[0]);

  // 12. Verify Student Acceptance Email
  const [acceptEmailLogs] = await pool.query(
    "SELECT id, recipient_email, type, subject, status, error_message, created_at FROM email_notifications WHERE recipient_email = ? AND type = 'MENTOR_ACCEPTED_STUDENT' ORDER BY id DESC LIMIT 1",
    [studentEmail]
  );
  console.log("\nStudent Acceptance Email Log in MySQL:", acceptEmailLogs[0]);

  // 13. Verify Student My Mentor API
  console.log("\n6. Checking My Mentor API for Rajasekar...");
  const myMentorRes = await fetch(`http://localhost:8081/api/student/${userId}/mentorship`);
  const myMentorData = await myMentorRes.json();
  console.log("My Mentor API Output:");
  console.log({
    mentorshipId: myMentorData.mentorshipId,
    status: myMentorData.status,
    rawStatus: myMentorData.rawStatus,
    mentorName: myMentorData.mentor?.name,
    jobTitle: myMentorData.mentor?.jobTitle,
    company: myMentorData.mentor?.company,
    domain: myMentorData.mentor?.domain,
    skills: myMentorData.mentor?.skills
  });

  await pool.end();
  console.log("\n==================================================");
  console.log("WORKFLOW EXECUTION COMPLETED");
  console.log("==================================================");
}

runRajasekarWorkflow().catch(err => {
  console.error("Workflow failed:", err);
  process.exit(1);
});
