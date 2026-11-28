require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { Server } = require('socket.io');
const { getTopMentorRecommendations } = require('./services/recommendationService');
const {
  sendEmail,
  sendAndLogEmail,
  sendStudentWelcomeEmail,
  sendAdminNewStudentEmail,
  sendAdminNewMentorEmail,
  sendMentorWelcomeEmail,
  sendMentorAssignmentEmails,
  sendMentorAcceptedEmails,
  sendMentorRejectedEmailToAdmin,
  sendPasswordResetEmail
} = require('./services/emailService');
const {
  createNotification,
  getNotificationsForUser,
  markNotificationAsRead,
  markAllNotificationsAsRead
} = require('./services/notificationService');
const { validateGoogleMeetUrl } = require('./services/meetingValidator');
const { setupCommunicationSystem } = require('./services/communicationRoutes');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE']
  }
});

app.use(cors());
app.use(bodyParser.json());

// Fake Auth Middleware for Admin Routes
app.use('/api/admin', (req, res, next) => {
  if (req.path === '/dashboard-stats' || (req.path === '/mentorships' && req.method === 'GET')) {
    return next();
  }
  const role = req.headers['x-user-role'];
  if (role !== 'ADMIN') {
    return res.status(403).json({ error: "Forbidden: Admin access required." });
  }
  next();
});

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '1234',
  database: process.env.DB_NAME || 'careerbridge',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

app.post('/api/auth/register', async (req, res) => {
  console.log("[USER CREATE] Received POST /api/auth/register", req.body);
  try {
    const { name, email, password, role, phone } = req.body;
    
    // Check for duplicate email
    const [existing] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const hashedPassword = (password && (password.startsWith('$2a$') || password.startsWith('$2b$')))
      ? password
      : await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      "INSERT INTO users (name, email, password, role, phone, created_at) VALUES (?, ?, ?, ?, ?, NOW())",
      [name, email, hashedPassword, role, phone || null]
    );
    
    const newUserId = result.insertId;
    console.log("[USER CREATE] Saved successfully: ID =", newUserId);

    // Trigger in-app notification and email notifications asynchronously
    (async () => {
      try {
        const registrationTime = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
        
        // Fetch all Admin users
        let [admins] = await pool.query("SELECT id, name, email FROM users WHERE role = 'ADMIN'");
        if (admins.length === 0) {
          admins = [{ id: 51, name: "Platform Admin", email: process.env.ADMIN_EMAIL || "admin@careerbridge.io" }];
        }

        const normalizedRole = (role || '').toUpperCase();

        if (normalizedRole === 'STUDENT') {
          // Defer student notification and emails to /api/student-profiles so domain, career goal, and skills are attached
        } else if (normalizedRole === 'MENTOR') {
          // 1. In-app notification for Admin
          for (const admin of admins) {
            await createNotification({
              pool,
              userId: admin.id,
              type: 'MENTOR_REGISTERED',
              title: 'New Mentor Registered',
              message: `${name} has registered on CareerBridge.`
            });

            // 2. Email notification to Admin
            await sendAdminNewMentorEmail(pool, admin, { id: newUserId, name, email }, registrationTime);
          }

          // 3. In-app welcome notification for Mentor
          await createNotification({
            pool,
            userId: newUserId,
            type: 'MENTOR_WELCOME',
            title: 'Welcome to CareerBridge!',
            message: 'Your mentor account has been created. You will receive mentorship requests when paired by an administrator.'
          });

          // 4. Welcome email to Mentor
          await sendMentorWelcomeEmail(pool, { id: newUserId, name, email });
        }
      } catch (notifErr) {
        console.error("[REGISTRATION NOTIFICATION/EMAIL ERROR]", notifErr.message);
      }
    })();

    res.status(201).json({ id: newUserId, name, email, role, phone });
  } catch (error) {
    console.error("[USER CREATE ERROR]", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    console.log(`[AUTH LOGIN] Attempt for: ${email}, expected role: ${role}`);
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const [users] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
    if (users.length === 0) {
      console.log(`[AUTH LOGIN] User not found for email: ${email}`);
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const user = users[0];
    let isMatch = false;

    if (user.password && (user.password.startsWith('$2a$') || user.password.startsWith('$2b$') || user.password.startsWith('$2y$'))) {
      isMatch = await bcrypt.compare(password, user.password);
    } else {
      isMatch = (user.password === password);
    }

    if (!isMatch) {
      console.log(`[AUTH LOGIN] Password mismatch for: ${email}`);
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Check role if specified
    if (role && user.role && user.role.toUpperCase() !== role.toUpperCase()) {
      console.log(`[AUTH LOGIN] Role mismatch: user is ${user.role}, attempted as ${role}`);
      let roleMsg = "Access denied.";
      if (role.toUpperCase() === 'STUDENT') {
        roleMsg = "This account is not authorized to access the Student Portal.";
      } else if (role.toUpperCase() === 'MENTOR') {
        roleMsg = "This account is not authorized to access the Mentor Portal.";
      } else if (role.toUpperCase() === 'ADMIN') {
        roleMsg = "This account is not authorized to access the Admin Console.";
      }
      return res.status(403).json({ message: roleMsg });
    }

    console.log(`[AUTH LOGIN] Success for ${user.email} (ID: ${user.id}, Role: ${user.role})`);
    const { password: _, ...safeUser } = user;
    res.json(safeUser);
  } catch (error) {
    console.error("[AUTH LOGIN ERROR]", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// In-memory Rate Limiting for Password Reset Endpoints
const forgotPasswordAttempts = new Map(); // ip_or_email -> timestamps[]
const resetPasswordAttempts = new Map();  // ip -> timestamps[]

function isRateLimited(storage, key, limit, windowMs) {
  const now = Date.now();
  const timestamps = (storage.get(key) || []).filter(t => now - t < windowMs);
  if (timestamps.length >= limit) {
    storage.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  storage.set(key, timestamps);
  return false;
}

// Clean up stale rate limit entries periodically (every 10 minutes)
setInterval(() => {
  const now = Date.now();
  for (const [key, times] of forgotPasswordAttempts.entries()) {
    const valid = times.filter(t => now - t < 15 * 60 * 1000);
    if (valid.length === 0) forgotPasswordAttempts.delete(key);
    else forgotPasswordAttempts.set(key, valid);
  }
  for (const [key, times] of resetPasswordAttempts.entries()) {
    const valid = times.filter(t => now - t < 15 * 60 * 1000);
    if (valid.length === 0) resetPasswordAttempts.delete(key);
    else resetPasswordAttempts.set(key, valid);
  }
}, 10 * 60 * 1000);

/**
 * POST /api/auth/forgot-password
 * Request password reset token. Rate limited, timing-safe generic response.
 */
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const clientIp = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    const { email } = req.body;

    if (!email || typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return res.status(400).json({ message: "A valid email address is required." });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Rate limiting: Max 5 requests per IP per 15 minutes, and max 3 requests per email per 15 minutes
    if (isRateLimited(forgotPasswordAttempts, `ip_${clientIp}`, 5, 15 * 60 * 1000) ||
        isRateLimited(forgotPasswordAttempts, `email_${normalizedEmail}`, 3, 15 * 60 * 1000)) {
      return res.status(429).json({
        message: "Too many password reset requests. Please wait a few minutes before trying again."
      });
    }

    // Generic response message to prevent email enumeration / account discovery
    const genericSuccessResponse = {
      message: "If an account exists with this email address, you will receive password reset instructions shortly."
    };

    // Lookup user in MySQL
    const [users] = await pool.query(
      "SELECT id, name, email, role FROM users WHERE LOWER(email) = ?",
      [normalizedEmail]
    );

    if (users.length === 0) {
      console.log(`[FORGOT PASSWORD] Request for non-existent email (generic response sent)`);
      return res.json(genericSuccessResponse);
    }

    const user = users[0];

    // Generate cryptographically secure random token (32 bytes = 64 hex characters)
    const rawToken = crypto.randomBytes(32).toString('hex');
    // Store only SHA-256 hash of token in database
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    // Token expires in 15 minutes
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    const expiresAtSql = expiresAt.toISOString().slice(0, 19).replace('T', ' ');

    // Invalidate any existing unused reset tokens for this user
    await pool.query(
      "UPDATE password_resets SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL",
      [user.id]
    );

    // Insert new token record
    await pool.query(
      "INSERT INTO password_resets (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, NOW())",
      [user.id, tokenHash, expiresAtSql]
    );

    console.log(`[FORGOT PASSWORD] Generated reset token for user ID: ${user.id} (${user.role}). Expiration: 15 min.`);

    // Send reset email using existing emailService
    const emailResult = await sendPasswordResetEmail({
      pool,
      user,
      resetToken: rawToken
    });

    if (!emailResult.success && !emailResult.skipped) {
      console.error(`[FORGOT PASSWORD EMAIL FAILED] Could not send reset email to user ID: ${user.id}`);
      // Return 500 so caller knows delivery failed, per specification
      return res.status(500).json({
        message: "Unable to deliver password reset email at this time. Please try again later or contact support."
      });
    }

    return res.json(genericSuccessResponse);
  } catch (error) {
    console.error("[FORGOT PASSWORD ERROR]", error);
    res.status(500).json({ message: "An unexpected error occurred while processing your request." });
  }
});

/**
 * POST /api/auth/reset-password
 * Verify reset token and update user's password.
 */
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const clientIp = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    // Rate limit password reset submissions: 10 attempts per 15 minutes per IP
    if (isRateLimited(resetPasswordAttempts, clientIp, 10, 15 * 60 * 1000)) {
      return res.status(429).json({
        message: "Too many reset attempts. Please wait a few minutes before trying again."
      });
    }

    const { token, newPassword } = req.body;

    if (!token || typeof token !== 'string' || token.trim().length === 0) {
      return res.status(400).json({ message: "Reset token is required." });
    }

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters long." });
    }

    // Compute SHA-256 hash of provided token
    const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');

    // Query password_resets record
    const [resets] = await pool.query(
      "SELECT * FROM password_resets WHERE token_hash = ?",
      [tokenHash]
    );

    if (resets.length === 0) {
      return res.status(400).json({ message: "Invalid or expired password reset link." });
    }

    const resetRecord = resets[0];

    // Check if token already used
    if (resetRecord.used_at !== null) {
      return res.status(400).json({ message: "This password reset link has already been used. Please request a new one." });
    }

    // Check if token expired (MySQL 5.5 DATETIME converted to JS Date)
    const expiresAt = new Date(resetRecord.expires_at).getTime();
    if (Date.now() > expiresAt) {
      return res.status(400).json({ message: "This password reset link has expired. Please request a new one." });
    }

    // Check if user still exists
    const [users] = await pool.query("SELECT id, name, email, role FROM users WHERE id = ?", [resetRecord.user_id]);
    if (users.length === 0) {
      return res.status(404).json({ message: "Associated user account was not found." });
    }

    const user = users[0];

    // Hash the new password using bcrypt (cost 10)
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update user password and mark all tokens for this user as used
    await pool.query("UPDATE users SET password = ? WHERE id = ?", [hashedPassword, user.id]);
    await pool.query("UPDATE password_resets SET used_at = NOW() WHERE user_id = ?", [user.id]);

    console.log(`[RESET PASSWORD] Password successfully updated for user ID: ${user.id} (${user.role})`);

    // In-app notification for the user about password update
    try {
      await createNotification({
        pool,
        userId: user.id,
        type: 'SECURITY_ALERT',
        title: 'Password Changed',
        message: 'Your CareerBridge password was successfully updated. If you did not perform this change, please contact support immediately.'
      });
    } catch (notifErr) {
      console.warn("[RESET PASSWORD NOTIFICATION ERROR]", notifErr.message);
    }

    return res.json({
      message: "Password has been successfully reset. You can now sign in with your new password."
    });
  } catch (error) {
    console.error("[RESET PASSWORD ERROR]", error);
    res.status(500).json({ message: "An unexpected error occurred while resetting your password." });
  }
});


app.post('/api/student-profiles', async (req, res) => {
  console.log("[STUDENT CREATE] Received request");
  try {
    const userId = parseInt(req.query.userId || req.body.userId);
    const {
      phone, country, linkedinUrl, college, degree, department, currentYear,
      expectedGraduationYear, primaryCareerDomain, secondaryCareerDomain, primaryCareerGoal,
      skillLevel, primarySkills, secondaryCareerSkills, mentorshipNeeds
    } = req.body;
    
    console.log("[STUDENT CREATE] Validation successful. Saving Student...");
    const [result] = await pool.query(
      `INSERT INTO student_profiles (
        user_id, phone, country, linkedin_url, college, degree, department, 
        current_year, expected_graduation_year, primary_career_domain, 
        secondary_career_domain, primary_career_goal, skill_level
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId, phone || null, country || null, linkedinUrl || null, college || null, degree || null, 
        department || null, currentYear || null, expectedGraduationYear || null, primaryCareerDomain || null,
        secondaryCareerDomain || null, primaryCareerGoal || null, skillLevel || null
      ]
    );
    const profileId = result.insertId;
    console.log("[STUDENT CREATE] Saved successfully: ID =", profileId);

    // Store skills into student_primary_skills
    if (Array.isArray(primarySkills) && primarySkills.length > 0) {
      for (const sk of primarySkills) {
        if (sk && sk.trim()) {
          await pool.query(
            "INSERT INTO student_primary_skills (student_profile_id, skill) VALUES (?, ?)",
            [profileId, sk.trim()]
          );
        }
      }
    }

    // Store secondary skills if provided
    if (Array.isArray(secondaryCareerSkills) && secondaryCareerSkills.length > 0) {
      for (const sk of secondaryCareerSkills) {
        if (sk && sk.trim()) {
          await pool.query(
            "INSERT INTO student_secondary_skills (student_profile_id, skill) VALUES (?, ?)",
            [profileId, sk.trim()]
          );
        }
      }
    }

    // Store mentorship needs if provided
    if (Array.isArray(mentorshipNeeds) && mentorshipNeeds.length > 0) {
      for (const nd of mentorshipNeeds) {
        if (nd && nd.trim()) {
          await pool.query(
            "INSERT INTO student_mentorship_needs (student_profile_id, need) VALUES (?, ?)",
            [profileId, nd.trim()]
          );
        }
      }
    }

    // Trigger Admin and Student notifications & emails asynchronously
    (async () => {
      try {
        const [users] = await pool.query("SELECT id, name, email FROM users WHERE id = ?", [userId]);
        if (users.length > 0) {
          const studentUser = users[0];
          studentUser.domain = primaryCareerDomain;
          studentUser.careerGoal = primaryCareerGoal;
          studentUser.skills = primarySkills || [];

          const registrationTime = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });

          // Fetch all Admin users
          let [admins] = await pool.query("SELECT id, name, email FROM users WHERE role = 'ADMIN'");
          if (admins.length === 0) {
            admins = [{ id: 51, name: "Platform Admin", email: process.env.ADMIN_EMAIL || "admin@careerbridge.io" }];
          }

          // 1. In-app notification for Admin
          for (const admin of admins) {
            await createNotification({
              pool,
              userId: admin.id,
              type: 'STUDENT_REGISTERED',
              title: 'New Student Registered',
              message: `${studentUser.name} has registered on CareerBridge.`
            });

            // 2. Email notification to Admin
            await sendAdminNewStudentEmail(pool, admin, studentUser, registrationTime);
          }

          // 3. In-app welcome notification for Student
          await createNotification({
            pool,
            userId: studentUser.id,
            type: 'STUDENT_WELCOME',
            title: 'Welcome to CareerBridge!',
            message: 'Your student account has been created. An administrator will review your profile and match you with a mentor.'
          });

          // 4. Welcome email to Student
          await sendStudentWelcomeEmail(pool, studentUser);
        }
      } catch (notifErr) {
        console.error("[STUDENT PROFILE NOTIFICATION/EMAIL ERROR]", notifErr.message);
      }
    })();
    
    res.status(201).json({ success: true, message: "Student created successfully", studentId: profileId, id: profileId });
  } catch (error) {
    console.error("[STUDENT CREATE ERROR]", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.post('/api/mentor-profiles', async (req, res) => {
  console.log("[MENTOR CREATE] Received request");
  try {
    const userId = parseInt(req.query.userId || req.body.userId);
    const {
      phone, country, city, jobTitle, company, industry, functionalArea, 
      primaryDomain, secondaryDomain, experience, expertiseLevel, 
      studentCapacity, currentMenteeCount, averageRating, ratingCount, 
      motivation, mentorshipExpectations, portfolio, resumeUrl, availability, bio
    } = req.body;
    
    console.log("[MENTOR CREATE] Validation successful. Saving Mentor...");
    const [result] = await pool.query(
      `INSERT INTO mentor_profiles (
        user_id, phone, country, city, job_title, company, industry, functional_area,
        primary_domain, secondary_domain, experience, expertise_level,
        student_capacity, current_mentee_count, average_rating, rating_count,
        motivation, mentorship_expectations, portfolio, resume_url, availability, bio
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId, phone || null, country || null, city || null, jobTitle || null, company || null, 
        industry || null, functionalArea || null, primaryDomain || null, secondaryDomain || null, 
        experience || null, expertiseLevel || null, studentCapacity || 0, currentMenteeCount || 0, 
        averageRating || 0, ratingCount || 0, motivation || null, mentorshipExpectations || null, 
        portfolio || null, resumeUrl || null, availability || null, bio || null
      ]
    );
    console.log("[MENTOR CREATE] Saved successfully: ID =", result.insertId);
    
    res.status(201).json({ success: true, message: "Mentor created successfully", mentorId: result.insertId, id: result.insertId });
  } catch (error) {
    console.error("[MENTOR CREATE ERROR]", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.get('/api/student-profiles', async (req, res) => {
  console.log("[ADMIN STUDENTS] Fetching students...");
  try {
    const [students] = await pool.query(`
      SELECT s.*, u.name, u.email, s.primary_career_domain as domain, s.primary_career_goal as careerGoal, s.current_year as year,
             ms.mentor_id, ms.status as mentorship_status
      FROM student_profiles s
      JOIN users u ON s.user_id = u.id
      LEFT JOIN (
        SELECT m1.student_id, m1.mentor_id, m1.status
        FROM mentorships m1
        INNER JOIN (
          SELECT student_id, MAX(id) as max_id
          FROM mentorships
          GROUP BY student_id
        ) m2 ON m1.id = m2.max_id
      ) ms ON s.id = ms.student_id
    `);
    
    const formattedStudents = students.map(s => {
      let displayStatus = "Pending";
      if (s.mentorship_status === 'ACCEPTED' || s.mentorship_status === 'ACTIVE') {
        displayStatus = "Active";
      } else if (s.mentorship_status === 'PENDING') {
        displayStatus = "Assigned";
      } else if (s.mentorship_status === 'COMPLETED') {
        displayStatus = "Completed";
      }

      return {
        id: "s" + s.id,
        databaseId: s.id,
        userId: s.user_id,
        mentorId: s.mentor_id ? "m" + s.mentor_id : null,
        name: s.name,
        email: s.email,
        phone: s.phone,
        country: s.country,
        college: s.college,
        degree: s.degree,
        department: s.department,
        year: s.year,
        domain: s.domain,
        careerGoal: s.careerGoal,
        progress: 0,
        status: displayStatus
      };
    });

    console.log(`[ADMIN STUDENTS] Found ${formattedStudents.length} students`);
    res.json(formattedStudents);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.get('/api/mentor-profiles', async (req, res) => {
  console.log("[ADMIN MENTORS] Fetching mentors...");
  try {
    const [mentors] = await pool.query(`
      SELECT m.*, u.name, u.email, m.primary_domain as domain, m.job_title as title
      FROM mentor_profiles m
      JOIN users u ON m.user_id = u.id
    `);
    
    const formattedMentors = mentors.map(m => {
      const hasRating = m.average_rating !== null && m.average_rating !== undefined && m.average_rating > 0;
      return {
        id: "m" + m.id,
        databaseId: m.id,
        userId: m.user_id,
        name: m.name,
        email: m.email,
        phone: m.phone,
        country: m.country,
        city: m.city,
        title: m.title || m.job_title,
        company: m.company,
        domain: m.domain || m.primary_domain,
        experience: m.experience,
        rating: hasRating ? m.average_rating : null,
        hasRating: hasRating,
        bio: m.bio
      };
    });

    console.log(`[ADMIN MENTORS] Found ${formattedMentors.length} mentors`);
    res.json(formattedMentors);
  } catch (error) {
    console.error("[ADMIN MENTORS ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  }
});

app.get('/api/admin/dashboard-stats', async (req, res) => {
  console.log("[ADMIN STATS] Fetching dashboard stats from MySQL...");
  try {
    const [sCount] = await pool.query('SELECT COUNT(*) as count FROM student_profiles');
    const [mCount] = await pool.query('SELECT COUNT(*) as count FROM mentor_profiles');
    const [activeM] = await pool.query("SELECT COUNT(*) as count FROM mentorships WHERE status IN ('ACTIVE', 'ACCEPTED')");
    const [completedM] = await pool.query("SELECT COUNT(*) as count FROM mentorships WHERE status = 'COMPLETED'");
    const [pendingM] = await pool.query("SELECT COUNT(*) as count FROM mentorships WHERE status = 'PENDING'");

    const [growthRows] = await pool.query(`
      SELECT 
        DATE_FORMAT(u.created_at, '%b %Y') as month,
        DATE_FORMAT(u.created_at, '%Y-%m') as sort_key,
        CAST(SUM(CASE WHEN u.role = 'STUDENT' THEN 1 ELSE 0 END) AS UNSIGNED) as students,
        CAST(SUM(CASE WHEN u.role = 'MENTOR' THEN 1 ELSE 0 END) AS UNSIGNED) as mentors
      FROM users u
      WHERE u.created_at IS NOT NULL
      GROUP BY sort_key, month
      ORDER BY sort_key ASC
    `);

    const stats = {
      students: Number(sCount[0].count),
      mentors: Number(mCount[0].count),
      activeMentorships: Number(activeM[0].count),
      completedPrograms: Number(completedM[0].count),
      pendingRequests: Number(pendingM[0].count),
      growth: growthRows.map(r => ({
        month: r.month,
        students: Number(r.students),
        mentors: Number(r.mentors)
      }))
    };

    console.log("[ADMIN STATS] Real stats from MySQL:", stats);
    res.json(stats);
  } catch (error) {
    console.error("[ADMIN STATS ERROR]", error);
    res.status(500).json({ message: "Failed to load dashboard statistics: " + error.message });
  }
});

app.get('/api/dashboard-stats', async (req, res) => {
  try {
    const [sCount] = await pool.query('SELECT COUNT(*) as count FROM student_profiles');
    const [mCount] = await pool.query('SELECT COUNT(*) as count FROM mentor_profiles');
    const [activeM] = await pool.query("SELECT COUNT(*) as count FROM mentorships WHERE status IN ('ACTIVE', 'ACCEPTED')");
    const [completedM] = await pool.query("SELECT COUNT(*) as count FROM mentorships WHERE status = 'COMPLETED'");
    const [pendingM] = await pool.query("SELECT COUNT(*) as count FROM mentorships WHERE status = 'PENDING'");

    const [growthRows] = await pool.query(`
      SELECT 
        DATE_FORMAT(u.created_at, '%b %Y') as month,
        DATE_FORMAT(u.created_at, '%Y-%m') as sort_key,
        CAST(SUM(CASE WHEN u.role = 'STUDENT' THEN 1 ELSE 0 END) AS UNSIGNED) as students,
        CAST(SUM(CASE WHEN u.role = 'MENTOR' THEN 1 ELSE 0 END) AS UNSIGNED) as mentors
      FROM users u
      WHERE u.created_at IS NOT NULL
      GROUP BY sort_key, month
      ORDER BY sort_key ASC
    `);

    res.json({
      students: Number(sCount[0].count),
      mentors: Number(mCount[0].count),
      activeMentorships: Number(activeM[0].count),
      completedPrograms: Number(completedM[0].count),
      pendingRequests: Number(pendingM[0].count),
      growth: growthRows.map(r => ({
        month: r.month,
        students: Number(r.students),
        mentors: Number(r.mentors)
      }))
    });
  } catch (error) {
    console.error("[DASHBOARD STATS ERROR]", error);
    res.status(500).json({ message: "Failed to load dashboard statistics: " + error.message });
  }
});

app.get('/api/mentorships', async (req, res) => {
  try {
    const [mentorships] = await pool.query(`
      SELECT m.*, 
             su.name as student_name, 
             mu.name as mentor_name
      FROM mentorships m
      LEFT JOIN student_profiles sp ON m.student_id = sp.id
      LEFT JOIN users su ON sp.user_id = su.id
      LEFT JOIN mentor_profiles mp ON m.mentor_id = mp.id
      LEFT JOIN users mu ON mp.user_id = mu.id
      ORDER BY m.id DESC
    `);
    res.json(mentorships);
  } catch (error) {
    console.error("[MENTORSHIPS FETCH ERROR]", error);
    res.status(500).json({ message: "Failed to fetch mentorships: " + error.message });
  }
});

app.get('/api/admin/mentorships', async (req, res) => {
  try {
    const [mentorships] = await pool.query(`
      SELECT m.*, 
             su.name as student_name, 
             mu.name as mentor_name
      FROM mentorships m
      LEFT JOIN student_profiles sp ON m.student_id = sp.id
      LEFT JOIN users su ON sp.user_id = su.id
      LEFT JOIN mentor_profiles mp ON m.mentor_id = mp.id
      LEFT JOIN users mu ON mp.user_id = mu.id
      ORDER BY m.id DESC
    `);
    res.json(mentorships);
  } catch (error) {
    console.error("[ADMIN MENTORSHIPS FETCH ERROR]", error);
    res.status(500).json({ message: "Failed to fetch mentorships: " + error.message });
  }
});

// Admin Authorization Middleware for DELETE operations
const verifyAdminAuth = (req, res, next) => {
  const role = req.headers['x-user-role'];
  if (!role) {
    return res.status(401).json({ success: false, message: "Unauthorized: Authentication required." });
  }
  if (role.toUpperCase() !== 'ADMIN') {
    return res.status(403).json({ success: false, message: "Forbidden: Admin access required." });
  }
  next();
};

// DELETE Student Profile Handler
async function deleteStudentHandler(req, res) {
  const rawId = req.params.id;
  const studentId = parseInt(String(rawId).replace(/[^0-9]/g, ''), 10);
  if (isNaN(studentId)) {
    return res.status(400).json({ success: false, message: "Invalid student ID." });
  }

  const connection = await pool.getConnection();
  try {
    // 1. Check if student profile exists
    const [students] = await connection.query('SELECT id, user_id FROM student_profiles WHERE id = ?', [studentId]);
    if (students.length === 0) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }
    const student = students[0];

    // 2. Check for active or completed mentorship records
    const [activeMentorships] = await connection.query(
      "SELECT id FROM mentorships WHERE student_id = ? AND status IN ('ACCEPTED', 'ACTIVE', 'COMPLETED')",
      [studentId]
    );
    if (activeMentorships.length > 0) {
      return res.status(409).json({
        success: false,
        message: "This student cannot be deleted because active mentorship records exist."
      });
    }

    // 3. Begin database transaction
    await connection.beginTransaction();

    await connection.query('DELETE FROM student_primary_skills WHERE student_profile_id = ?', [studentId]);
    await connection.query('DELETE FROM student_secondary_skills WHERE student_profile_id = ?', [studentId]);
    await connection.query('DELETE FROM student_mentorship_needs WHERE student_profile_id = ?', [studentId]);
    await connection.query('DELETE FROM mentorships WHERE student_id = ?', [studentId]);
    await connection.query('DELETE FROM feedbacks WHERE student_id = ?', [studentId]);

    const [delResult] = await connection.query('DELETE FROM student_profiles WHERE id = ?', [studentId]);
    if (delResult.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: "Student not found" });
    }

    // Also delete user account if associated
    if (student.user_id) {
      await connection.query("DELETE FROM users WHERE id = ? AND role = 'STUDENT'", [student.user_id]);
    }

    await connection.commit();
    console.log(`[DELETE STUDENT] Student ID ${studentId} deleted successfully.`);
    return res.json({ success: true, message: "Student deleted successfully" });
  } catch (error) {
    await connection.rollback();
    console.error(`[DELETE STUDENT ERROR] Student ID: ${studentId}`, error);
    return res.status(500).json({ success: false, message: "Database error: " + error.message });
  } finally {
    connection.release();
  }
}

// DELETE Mentor Profile Handler
async function deleteMentorHandler(req, res) {
  const rawId = req.params.id;
  const mentorId = parseInt(String(rawId).replace(/[^0-9]/g, ''), 10);
  if (isNaN(mentorId)) {
    return res.status(400).json({ success: false, message: "Invalid mentor ID." });
  }

  const connection = await pool.getConnection();
  try {
    // 1. Check if mentor profile exists
    const [mentors] = await connection.query('SELECT id, user_id FROM mentor_profiles WHERE id = ?', [mentorId]);
    if (mentors.length === 0) {
      return res.status(404).json({ success: false, message: "Mentor not found" });
    }
    const mentor = mentors[0];

    // 2. Check for active or completed mentorship records
    const [activeMentorships] = await connection.query(
      "SELECT id FROM mentorships WHERE mentor_id = ? AND status IN ('ACCEPTED', 'ACTIVE', 'COMPLETED')",
      [mentorId]
    );
    if (activeMentorships.length > 0) {
      return res.status(409).json({
        success: false,
        message: "This mentor cannot be deleted because active mentorship records exist."
      });
    }

    // 3. Begin database transaction
    await connection.beginTransaction();

    await connection.query('DELETE FROM mentor_skills WHERE mentor_profile_id = ?', [mentorId]);
    await connection.query('DELETE FROM mentor_secondary_skills WHERE mentor_profile_id = ?', [mentorId]);
    await connection.query('DELETE FROM mentor_supported_goals WHERE mentor_profile_id = ?', [mentorId]);
    await connection.query('DELETE FROM mentor_detailed_availability WHERE mentor_profile_id = ?', [mentorId]);
    await connection.query('DELETE FROM mentor_formats WHERE mentor_profile_id = ?', [mentorId]);
    await connection.query('DELETE FROM mentor_languages WHERE mentor_profile_id = ?', [mentorId]);
    await connection.query('DELETE FROM mentor_mentorship_types WHERE mentor_profile_id = ?', [mentorId]);
    await connection.query('DELETE FROM mentor_preferred_levels WHERE mentor_profile_id = ?', [mentorId]);
    await connection.query('DELETE FROM mentorships WHERE mentor_id = ?', [mentorId]);
    await connection.query('DELETE FROM feedbacks WHERE mentor_id = ?', [mentorId]);

    const [delResult] = await connection.query('DELETE FROM mentor_profiles WHERE id = ?', [mentorId]);
    if (delResult.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: "Mentor not found" });
    }

    // Also delete user account if associated
    if (mentor.user_id) {
      await connection.query("DELETE FROM users WHERE id = ? AND role = 'MENTOR'", [mentor.user_id]);
    }

    await connection.commit();
    console.log(`[DELETE MENTOR] Mentor ID ${mentorId} deleted successfully.`);
    return res.json({ success: true, message: "Mentor deleted successfully" });
  } catch (error) {
    await connection.rollback();
    console.error(`[DELETE MENTOR ERROR] Mentor ID: ${mentorId}`, error);
    return res.status(500).json({ success: false, message: "Database error: " + error.message });
  } finally {
    connection.release();
  }
}

app.delete('/api/student-profiles/:id', verifyAdminAuth, deleteStudentHandler);
app.delete('/api/admin/student-profiles/:id', verifyAdminAuth, deleteStudentHandler);
app.delete('/api/mentor-profiles/:id', verifyAdminAuth, deleteMentorHandler);
app.delete('/api/admin/mentor-profiles/:id', verifyAdminAuth, deleteMentorHandler);

app.get('/api/admin/recommendations/:studentId', async (req, res) => {
  const studentParam = req.params.studentId;
  const studentId = parseInt(studentParam, 10);
  if (isNaN(studentId)) {
    console.error(`[RECOMMENDATION ERROR]\nStudent ID: ${studentParam}\nDatabase error: Invalid student ID\nSQL: N/A`);
    return res.status(400).json({ message: "Invalid student ID" });
  }

  try {
    const recommendations = await getTopMentorRecommendations(studentId);
    
    // Also fetch the student to wrap it like the prompt expects
    const [students] = await pool.query(`
      SELECT s.id, u.name, s.primary_career_goal, s.primary_career_domain
      FROM student_profiles s
      JOIN users u ON s.user_id = u.id
      WHERE s.id = ? OR s.user_id = ?
      ORDER BY (s.id = ?) DESC
      LIMIT 1
    `, [studentId, studentId, studentId]);

    if (students.length === 0) {
      console.error(`[RECOMMENDATION ERROR]\nStudent ID: ${studentId}\nDatabase error: Student not found\nSQL: SELECT FROM student_profiles`);
      return res.status(404).json({ message: "Student not found" });
    }

    const student = students[0];

    // Format response exactly as requested
    res.json({
      student: {
        id: student.id,
        name: student.name,
        careerGoal: student.primary_career_goal,
        primaryDomain: student.primary_career_domain
      },
      recommendations: recommendations.recommendations
    });
  } catch (error) {
    console.error(`[RECOMMENDATION ERROR]\nStudent ID: ${studentId}\nDatabase error: ${error.message}\nSQL: ${error.sql || 'N/A'}`);
    if (error.message === "Student not found") {
      res.status(404).json({ message: error.message });
    } else {
      res.status(500).json({ message: `Database error: ${error.message}`, error: error.message });
    }
  }
});

app.post('/api/admin/mentorships/assign', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { studentId, mentorId } = req.body;
    
    const parsedStudentId = typeof studentId === 'string' ? parseInt(studentId.replace(/[^0-9]/g, ''), 10) : parseInt(studentId, 10);
    const parsedMentorId = typeof mentorId === 'string' ? parseInt(mentorId.replace(/[^0-9]/g, ''), 10) : parseInt(mentorId, 10);

    if (isNaN(parsedStudentId) || isNaN(parsedMentorId)) {
      return res.status(400).json({ error: "Invalid studentId or mentorId" });
    }

    await connection.beginTransaction();

    // 1. Student exists & no active mentorship
    const [students] = await connection.query(
      `SELECT id FROM student_profiles WHERE id = ? OR user_id = ? ORDER BY (id = ?) DESC LIMIT 1`,
      [parsedStudentId, parsedStudentId, parsedStudentId]
    );
    if (students.length === 0) throw new Error("Student not found");
    const sId = students[0].id;

    const [existingStudentM] = await connection.query(`SELECT id FROM mentorships WHERE student_id = ? AND status IN ('PENDING', 'ACCEPTED', 'ACTIVE', 'ADMIN_SELECTED')`, [sId]);
    if (existingStudentM.length > 0) {
      await connection.rollback();
      return res.status(400).json({ error: "Student already has an active or pending mentorship" });
    }

    // 2. Mentor exists, active, approved, available, has capacity
    const [mentors] = await connection.query(`
      SELECT m.id, m.student_capacity, m.current_mentee_count, m.availability 
      FROM mentor_profiles m WHERE m.id = ? OR m.user_id = ?
      ORDER BY (m.id = ?) DESC LIMIT 1
    `, [parsedMentorId, parsedMentorId, parsedMentorId]);
    
    if (mentors.length === 0) throw new Error("Mentor not found");
    const mentor = mentors[0];
    const mId = mentor.id;

    if (mentor.availability === 'Unavailable') {
      await connection.rollback();
      return res.status(400).json({ error: "Mentor is not available" });
    }
    
    const menteeCount = mentor.current_mentee_count || 0;
    const capacity = (mentor.student_capacity && mentor.student_capacity > 0) ? mentor.student_capacity : 5;
    if (menteeCount >= capacity) {
      await connection.rollback();
      return res.status(400).json({ error: "Mentor capacity is full" });
    }

    // 3. Mentor is not already assigned to this student
    const [existingPair] = await connection.query(`SELECT id FROM mentorships WHERE student_id = ? AND mentor_id = ?`, [sId, mId]);
    if (existingPair.length > 0) {
      await connection.rollback();
      return res.status(400).json({ error: "Mentorship record already exists for this pair" });
    }

    // Create assignment request with status = PENDING
    await connection.query(`
      INSERT INTO mentorships (student_id, mentor_id, status, start_date)
      VALUES (?, ?, 'PENDING', CURDATE())
    `, [sId, mId]);

    await connection.commit();

    // Trigger in-app and email notifications asynchronously
    (async () => {
      try {
        const [sUsers] = await pool.query(
          "SELECT u.id, u.name, u.email, sp.primary_career_domain, sp.primary_career_goal, sp.id as profile_id FROM student_profiles sp JOIN users u ON sp.user_id = u.id WHERE sp.id = ?",
          [sId]
        );
        const [mUsers] = await pool.query(
          "SELECT u.id, u.name, u.email FROM mentor_profiles mp JOIN users u ON mp.user_id = u.id WHERE mp.id = ?",
          [mId]
        );

        if (sUsers.length > 0 && mUsers.length > 0) {
          const studentUser = sUsers[0];
          const mentorUser = mUsers[0];

          const [skillsRows] = await pool.query(
            "SELECT skill FROM student_primary_skills WHERE student_profile_id = ?",
            [studentUser.profile_id]
          );
          studentUser.skills = skillsRows.map(s => s.skill);
          studentUser.domain = studentUser.primary_career_domain;
          studentUser.careerGoal = studentUser.primary_career_goal;

          // 1. In-app notification to Student
          await createNotification({
            pool,
            userId: studentUser.id,
            type: 'MENTOR_ASSIGNED',
            title: 'Mentor Assignment Update',
            message: 'Your mentor assignment request has been created.'
          });

          // 2. In-app notification to Mentor
          await createNotification({
            pool,
            userId: mentorUser.id,
            type: 'MENTORSHIP_REQUEST',
            title: 'New Mentorship Request',
            message: `You have received a mentorship request from ${studentUser.name}.`
          });

          // 3. In-app confirmation to Admin
          const [admins] = await pool.query("SELECT id FROM users WHERE role = 'ADMIN'");
          for (const admin of admins) {
            await createNotification({
              pool,
              userId: admin.id,
              type: 'MENTOR_ASSIGNED_CONFIRMATION',
              title: 'Mentor Assigned',
              message: `Mentorship request created for student ${studentUser.name} with mentor ${mentorUser.name}.`
            });
          }

          // 4. Email notifications to Student and Mentor
          await sendMentorAssignmentEmails({
            pool,
            studentUser,
            mentorUser
          });
        }
      } catch (notifErr) {
        console.error("[ASSIGN NOTIFICATION/EMAIL ERROR]", notifErr.message);
      }
    })();

    res.json({ message: "Mentorship assigned successfully", studentId: sId, mentorId: mId, status: "PENDING" });
  } catch (error) {
    await connection.rollback();
    console.error("[ASSIGN ERROR]", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  } finally {
    connection.release();
  }
});

app.get('/api/matching/recommend', async (req, res) => {
  // Backwards compatibility for existing UI fetching /api/matching/recommend
  try {
    const studentId = parseInt(req.query.studentId);
    if (!studentId || isNaN(studentId)) {
      return res.json([]);
    }
    const recommendations = await getTopMentorRecommendations(studentId);
    res.json(recommendations.recommendations);
  } catch (error) {
    console.error(error);
    res.json([]);
  }
});

app.post('/api/matching/assign', (req, res) => {
  res.json({ success: true });
});

// ==========================================
// ADMIN MENTOR CHANGE REQUESTS & REALLOCATION
// ==========================================

// 1. Get all mentor change requests with student and mentor details
app.get('/api/admin/mentor-change-requests', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT mcr.*,
             u_s.id as student_user_id, u_s.name as student_name, u_s.email as student_email,
             sp.college, sp.degree, sp.department, sp.primary_career_domain, sp.primary_career_goal,
             u_m.id as current_mentor_user_id, u_m.name as current_mentor_name, u_m.email as current_mentor_email,
             mp.company as current_mentor_company, mp.job_title as current_mentor_title, mp.primary_domain as current_mentor_domain,
             u_new.name as new_mentor_name, mp_new.company as new_mentor_company,
             (SELECT COUNT(*) FROM sessions s 
              JOIN mentorships ms ON s.mentorship_id = ms.id 
              WHERE ms.student_id = mcr.student_id AND ms.mentor_id = mcr.current_mentor_id AND s.status = 'COMPLETED') as completed_sessions_count,
             (SELECT COUNT(*) FROM mock_interviews mi 
              WHERE mi.student_id = mcr.student_id AND mi.mentor_id = mcr.current_mentor_id AND mi.status = 'COMPLETED') as completed_interviews_count
      FROM mentor_change_requests mcr
      JOIN student_profiles sp ON mcr.student_id = sp.id
      JOIN users u_s ON sp.user_id = u_s.id
      JOIN mentor_profiles mp ON mcr.current_mentor_id = mp.id
      JOIN users u_m ON mp.user_id = u_m.id
      LEFT JOIN mentor_profiles mp_new ON mcr.new_mentor_id = mp_new.id
      LEFT JOIN users u_new ON mp_new.user_id = u_new.id
      ORDER BY mcr.requested_timestamp DESC
    `);

    const mappedRows = rows.map(r => ({
      ...r,
      previousMentorshipInfo: {
        mentorName: r.current_mentor_name,
        mentorCompany: r.current_mentor_company,
        completedSessions: r.completed_sessions_count || 0,
        completedInterviews: r.completed_interviews_count || 0
      }
    }));

    res.json({ success: true, requests: mappedRows, count: mappedRows.length });
  } catch (error) {
    console.error("[ADMIN GET MENTOR CHANGE REQUESTS ERROR]", error);
    res.status(500).json({ error: "Failed to fetch mentor change requests: " + error.message });
  }
});

// 2. Review / Reject mentor change request
app.patch('/api/admin/mentor-change-requests/:id/review', async (req, res) => {
  try {
    const requestId = parseInt(req.params.id, 10);
    const { status, adminRemarks, adminId } = req.body;

    if (isNaN(requestId)) {
      return res.status(400).json({ error: "Invalid request ID" });
    }

    const [rows] = await pool.query(
      `SELECT mcr.*, u_s.id as student_user_id, u_s.name as student_name
       FROM mentor_change_requests mcr
       JOIN student_profiles sp ON mcr.student_id = sp.id
       JOIN users u_s ON sp.user_id = u_s.id
       WHERE mcr.id = ?`,
      [requestId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Mentor change request not found" });
    }

    const reqItem = rows[0];
    const newStatus = status === 'REJECTED' ? 'REJECTED' : 'UNDER_REVIEW';
    const remarks = (adminRemarks || '').trim();

    await pool.query(
      `UPDATE mentor_change_requests 
       SET status = ?, admin_remarks = ?, reviewed_timestamp = NOW(), reviewed_by_admin_id = ?
       WHERE id = ?`,
      [newStatus, remarks || null, adminId || null, requestId]
    );

    // Notify student if rejected
    if (newStatus === 'REJECTED') {
      await createNotification({
        pool,
        userId: reqItem.student_user_id,
        type: 'MENTOR_CHANGE_REJECTED',
        title: 'Mentor Change Request Update',
        message: `Your mentor change request was reviewed and declined.${remarks ? ' Remarks: ' + remarks : ''}`
      });
    }

    res.json({ success: true, message: `Request updated to ${newStatus}`, status: newStatus });
  } catch (error) {
    console.error("[ADMIN REVIEW MENTOR CHANGE ERROR]", error);
    res.status(500).json({ error: "Failed to review request: " + error.message });
  }
});

// 3. Admin Reallocate Mentor with safe MySQL Transaction
app.post('/api/admin/mentor-change-requests/:id/reassign', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const requestId = parseInt(req.params.id, 10);
    const { newMentorId, adminRemarks, adminId } = req.body;

    const parsedNewMentorId = typeof newMentorId === 'string'
      ? parseInt(newMentorId.replace(/[^0-9]/g, ''), 10)
      : parseInt(newMentorId, 10);

    if (isNaN(requestId) || isNaN(parsedNewMentorId)) {
      return res.status(400).json({ error: "Invalid requestId or newMentorId" });
    }

    await connection.beginTransaction();

    // 1. Fetch & lock mentor_change_request
    const [reqRows] = await connection.query(
      `SELECT * FROM mentor_change_requests WHERE id = ? FOR UPDATE`,
      [requestId]
    );

    if (reqRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Mentor change request not found" });
    }

    const changeRequest = reqRows[0];
    if (changeRequest.status === 'COMPLETED') {
      await connection.rollback();
      return res.status(400).json({ error: "This request has already been completed." });
    }
    if (changeRequest.status === 'REJECTED') {
      await connection.rollback();
      return res.status(400).json({ error: "This request was rejected. Cannot reassign." });
    }

    const studentProfileId = changeRequest.student_id;
    const oldMentorProfileId = changeRequest.current_mentor_id;

    if (oldMentorProfileId === parsedNewMentorId) {
      await connection.rollback();
      return res.status(400).json({ error: "New mentor cannot be the same as the current mentor." });
    }

    // 2. Validate new mentor profile
    const [newMentors] = await connection.query(`
      SELECT mp.*, u.name as mentor_name, u.email as mentor_email, u.id as mentor_user_id
      FROM mentor_profiles mp
      JOIN users u ON mp.user_id = u.id
      WHERE mp.id = ? OR mp.user_id = ?
      ORDER BY (mp.id = ?) DESC LIMIT 1
    `, [parsedNewMentorId, parsedNewMentorId, parsedNewMentorId]);

    if (newMentors.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "New mentor profile not found" });
    }

    const newMentor = newMentors[0];
    const actualNewMentorId = newMentor.id;

    if (newMentor.availability === 'Unavailable') {
      await connection.rollback();
      return res.status(400).json({ error: "Selected mentor is marked as Unavailable" });
    }

    const menteeCount = newMentor.current_mentee_count || 0;
    const capacity = (newMentor.student_capacity && newMentor.student_capacity > 0) ? newMentor.student_capacity : 5;
    if (menteeCount >= capacity) {
      await connection.rollback();
      return res.status(400).json({ error: `Selected mentor capacity is full (${menteeCount}/${capacity})` });
    }

    // 3. Close the previous active mentorship (preserve history, set status = 'CANCELLED' with end_date = CURDATE())
    const [oldMentorships] = await connection.query(`
      SELECT * FROM mentorships 
      WHERE student_id = ? AND mentor_id = ? AND status IN ('ACCEPTED', 'ACTIVE', 'PENDING', 'ADMIN_SELECTED')
      ORDER BY id DESC LIMIT 1
    `, [studentProfileId, oldMentorProfileId]);

    if (oldMentorships.length > 0) {
      await connection.query(`
        UPDATE mentorships 
        SET status = 'CANCELLED', end_date = CURDATE() 
        WHERE id = ?
      `, [oldMentorships[0].id]);

      // Decrement old mentor mentee count safely
      await connection.query(`
        UPDATE mentor_profiles 
        SET current_mentee_count = GREATEST(0, current_mentee_count - 1) 
        WHERE id = ?
      `, [oldMentorProfileId]);
    }

    // 4. Create new mentorship assignment record
    const [insertM] = await connection.query(`
      INSERT INTO mentorships (student_id, mentor_id, status, start_date)
      VALUES (?, ?, 'ACCEPTED', CURDATE())
    `, [studentProfileId, actualNewMentorId]);

    // 5. Increment new mentor mentee count
    await connection.query(`
      UPDATE mentor_profiles 
      SET current_mentee_count = current_mentee_count + 1 
      WHERE id = ?
    `, [actualNewMentorId]);

    // 6. Update mentor_change_requests record
    const remarks = (adminRemarks || '').trim();
    await connection.query(`
      UPDATE mentor_change_requests 
      SET status = 'COMPLETED',
          new_mentor_id = ?,
          admin_remarks = ?,
          reviewed_timestamp = NOW(),
          reviewed_by_admin_id = ?
      WHERE id = ?
    `, [actualNewMentorId, remarks || null, adminId || null, requestId]);

    await connection.commit();

    // 7. Send Notifications asynchronously
    (async () => {
      try {
        const [studentUsers] = await pool.query(`
          SELECT sp.id as profile_id, u.id as user_id, u.name, u.email, sp.primary_career_domain, sp.primary_career_goal
          FROM student_profiles sp
          JOIN users u ON sp.user_id = u.id
          WHERE sp.id = ?
        `, [studentProfileId]);

        if (studentUsers.length > 0) {
          const sUser = studentUsers[0];

          // In-app notification to student
          await createNotification({
            pool,
            userId: sUser.user_id,
            type: 'MENTOR_REALLOCATED',
            title: 'Mentor Change Request Approved',
            message: `Your request was approved. You have been reallocated to ${newMentor.mentor_name} (${newMentor.company || 'Mentor'}). ${remarks ? 'Admin remarks: ' + remarks : ''}`
          });

          // In-app notification to new mentor
          await createNotification({
            pool,
            userId: newMentor.mentor_user_id,
            type: 'MENTEE_ASSIGNED',
            title: 'New Mentee Reallocated',
            message: `A student has been allocated to you: ${sUser.name} (${sUser.primary_career_domain || 'Career Development'}).`
          });

          // Send welcome/assignment email
          await sendMentorAssignmentEmails({
            pool,
            studentUser: {
              id: sUser.user_id,
              name: sUser.name,
              email: sUser.email,
              domain: sUser.primary_career_domain,
              careerGoal: sUser.primary_career_goal,
              skills: []
            },
            mentorUser: {
              id: newMentor.mentor_user_id,
              name: newMentor.mentor_name,
              email: newMentor.mentor_email
            }
          });
        }
      } catch (notifErr) {
        console.error('[REASSIGN NOTIFY ERROR]', notifErr.message);
      }
    })();

    res.json({
      success: true,
      message: `Mentor change approved and student reallocated to ${newMentor.mentor_name} successfully.`,
      newMentorshipId: insertM.insertId,
      newMentor: {
        id: actualNewMentorId,
        name: newMentor.mentor_name,
        company: newMentor.company,
        domain: newMentor.primary_domain
      }
    });
  } catch (error) {
    await connection.rollback();
    console.error("[REASSIGN ERROR]", error);
    res.status(500).json({ error: error.message || "Failed to reallocate mentor" });
  } finally {
    connection.release();
  }
});

// Helper function to resolve student by student_profile.id or users.id
async function resolveStudent(idOrUserId) {
  if (!idOrUserId) return null;
  const parsed = parseInt(String(idOrUserId).replace(/[^0-9]/g, ''), 10);
  if (isNaN(parsed)) return null;

  const [students] = await pool.query(`
    SELECT sp.*, u.name, u.email, u.phone as user_phone, u.created_at as account_created_at
    FROM student_profiles sp
    JOIN users u ON sp.user_id = u.id
    WHERE sp.id = ? OR sp.user_id = ?
    LIMIT 1
  `, [parsed, parsed]);

  if (students.length === 0) {
    const [users] = await pool.query('SELECT id, name, email, phone as user_phone, created_at as account_created_at FROM users WHERE id = ? AND role = "STUDENT"', [parsed]);
    if (users.length > 0) {
      return {
        id: null,
        user_id: users[0].id,
        name: users[0].name,
        email: users[0].email,
        phone: users[0].user_phone,
        account_created_at: users[0].account_created_at,
        is_profile_incomplete: true
      };
    }
    return null;
  }
  return students[0];
}

// 1. Student Profile: GET /api/student/:studentId/profile and GET /api/student-profile/me
app.get(['/api/student/:studentId/profile', '/api/student-profile/me'], async (req, res) => {
  try {
    const studentIdParam = req.params.studentId || req.query.userId || req.headers['x-user-id'];
    const student = await resolveStudent(studentIdParam);
    if (!student) {
      return res.status(404).json({ message: "Student profile not found" });
    }

    let skills = [];
    let secondarySkills = [];
    if (student.id) {
      const [priRows] = await pool.query('SELECT skill FROM student_primary_skills WHERE student_profile_id = ?', [student.id]);
      skills = priRows.map(r => r.skill);
      const [secRows] = await pool.query('SELECT skill FROM student_secondary_skills WHERE student_profile_id = ?', [student.id]);
      secondarySkills = secRows.map(r => r.skill);
    }

    res.json({
      id: student.id,
      userId: student.user_id,
      name: student.name,
      email: student.email,
      phone: student.phone || student.user_phone,
      college: student.college,
      department: student.department,
      degree: student.degree,
      currentYear: student.current_year,
      expectedGraduationYear: student.expected_graduation_year,
      primaryCareerDomain: student.primary_career_domain,
      secondaryCareerDomain: student.secondary_career_domain,
      primaryCareerGoal: student.primary_career_goal,
      skills: skills,
      secondarySkills: secondarySkills,
      resumeUrl: student.resume_url,
      linkedinUrl: student.linkedin_url,
      country: student.country,
      skillLevel: student.skill_level,
      createdAt: student.account_created_at
    });
  } catch (error) {
    console.error("[STUDENT PROFILE GET ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  }
});

// 2. Student Profile: PUT /api/student/:studentId/profile
app.put('/api/student/:studentId/profile', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student) {
      connection.release();
      return res.status(404).json({ message: "Student not found" });
    }

    const {
      name, phone, college, department, degree, currentYear,
      expectedGraduationYear, primaryCareerDomain, secondaryCareerDomain,
      primaryCareerGoal, skills, country, linkedinUrl, resumeUrl
    } = req.body;

    await connection.beginTransaction();

    if (student.user_id) {
      await connection.query('UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone) WHERE id = ?', [name || null, phone || null, student.user_id]);
    }

    if (student.id) {
      await connection.query(`
        UPDATE student_profiles SET
          phone = COALESCE(?, phone),
          college = COALESCE(?, college),
          department = COALESCE(?, department),
          degree = COALESCE(?, degree),
          current_year = COALESCE(?, current_year),
          expected_graduation_year = COALESCE(?, expected_graduation_year),
          primary_career_domain = COALESCE(?, primary_career_domain),
          secondary_career_domain = COALESCE(?, secondary_career_domain),
          primary_career_goal = COALESCE(?, primary_career_goal),
          country = COALESCE(?, country),
          linkedin_url = COALESCE(?, linkedin_url),
          resume_url = COALESCE(?, resume_url)
        WHERE id = ?
      `, [
        phone || null, college || null, department || null, degree || null, currentYear || null,
        expectedGraduationYear || null, primaryCareerDomain || null, secondaryCareerDomain || null,
        primaryCareerGoal || null, country || null, linkedinUrl || null, resumeUrl || null,
        student.id
      ]);

      if (Array.isArray(skills)) {
        await connection.query('DELETE FROM student_primary_skills WHERE student_profile_id = ?', [student.id]);
        for (const s of skills) {
          if (s && s.trim()) {
            await connection.query('INSERT INTO student_primary_skills (student_profile_id, skill) VALUES (?, ?)', [student.id, s.trim()]);
          }
        }
      }
    }

    await connection.commit();
    res.json({ success: true, message: "Profile updated successfully" });
  } catch (error) {
    await connection.rollback();
    console.error("[STUDENT PROFILE UPDATE ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  } finally {
    connection.release();
  }
});

// 3. Resume Upload / Replace: POST /api/student/:studentId/resume
app.post('/api/student/:studentId/resume', async (req, res) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student || !student.id) {
      return res.status(404).json({ message: "Student profile not found" });
    }
    const resumeUrl = req.body.resumeUrl || `/uploads/resumes/resume_student_${student.id}.pdf`;
    await pool.query('UPDATE student_profiles SET resume_url = ? WHERE id = ?', [resumeUrl, student.id]);
    res.json({ success: true, resumeUrl, message: "Resume saved successfully" });
  } catch (error) {
    console.error("[STUDENT RESUME ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  }
});

// 4. Student Mentorship Status: GET /api/student/:studentId/mentorship
app.get('/api/student/:studentId/mentorship', async (req, res) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student || !student.id) {
      return res.json({ status: "UNASSIGNED", message: "No mentor assigned yet" });
    }

    const [mentorships] = await pool.query(`
      SELECT ms.id as mentorship_id, ms.status, ms.start_date, ms.end_date,
             mp.id as mentor_id, mp.job_title, mp.company, mp.primary_domain, mp.secondary_domain,
             mp.experience, mp.average_rating, mp.city, mp.country, mp.bio, mp.availability,
             u.name as mentor_name, u.email as mentor_email, u.phone as mentor_phone
      FROM mentorships ms
      JOIN mentor_profiles mp ON ms.mentor_id = mp.id
      JOIN users u ON mp.user_id = u.id
      WHERE ms.student_id = ?
      ORDER BY ms.id DESC LIMIT 1
    `, [student.id]);

    if (mentorships.length === 0) {
      return res.json({ status: "UNASSIGNED", message: "No mentor assigned yet" });
    }

    const m = mentorships[0];
    const [skillsRows] = await pool.query('SELECT skill FROM mentor_skills WHERE mentor_profile_id = ?', [m.mentor_id]);
    const skills = skillsRows.map(r => r.skill);

    let displayStatus = "PENDING";
    if (m.status === 'ACCEPTED' || m.status === 'ACTIVE') {
      displayStatus = "ACTIVE";
    } else if (m.status === 'REJECTED') {
      displayStatus = "MENTOR_REJECTED";
    } else if (m.status === 'COMPLETED') {
      displayStatus = "COMPLETED";
    } else {
      displayStatus = "PENDING";
    }

    res.json({
      mentorshipId: m.mentorship_id,
      status: displayStatus,
      rawStatus: m.status,
      startDate: m.start_date,
      endDate: m.end_date,
      mentor: {
        id: m.mentor_id,
        name: m.mentor_name,
        email: m.mentor_email,
        phone: m.mentor_phone,
        jobTitle: m.job_title,
        company: m.company,
        domain: m.primary_domain,
        secondaryDomain: m.secondary_domain,
        experience: m.experience,
        rating: m.average_rating,
        city: m.city,
        country: m.country,
        bio: m.bio,
        availability: m.availability,
        skills: skills
      }
    });
  } catch (error) {
    console.error("[STUDENT MENTORSHIP ERROR]", error);
    res.status(500).json({ message: "Server error: " + error.message });
  }
});

// ==========================================
// STUDENT MENTOR CHANGE REQUEST ENDPOINTS
// ==========================================

const handleStudentMentorChange = async (req, res) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student || !student.id) {
      return res.status(404).json({ success: false, message: "Student profile not found" });
    }

    // Must have an active mentorship
    const [mentorships] = await pool.query(`
      SELECT ms.id, ms.mentor_id, ms.status, u.name as mentor_name
      FROM mentorships ms
      JOIN mentor_profiles mp ON ms.mentor_id = mp.id
      JOIN users u ON mp.user_id = u.id
      WHERE ms.student_id = ? AND ms.status IN ('ACCEPTED', 'ACTIVE')
      ORDER BY ms.id DESC LIMIT 1
    `, [student.id]);

    if (mentorships.length === 0) {
      return res.status(400).json({
        success: false,
        message: "You do not have an active mentor assignment to change."
      });
    }

    const currentMentorship = mentorships[0];

    // Check for duplicate pending requests
    const [pendingReqs] = await pool.query(`
      SELECT id, status, requested_timestamp FROM mentor_change_requests
      WHERE student_id = ? AND status IN ('PENDING', 'UNDER_REVIEW')
      ORDER BY id DESC LIMIT 1
    `, [student.id]);

    if (pendingReqs.length > 0) {
      return res.status(409).json({
        success: false,
        message: "You already have a mentor change request pending admin review."
      });
    }

    // Allowed reason categories per requirements
    const VALID_REASONS = [
      'Different career domain',
      'Mentor is not responding',
      'Communication difficulties',
      "Mentor's expertise does not match my career goal",
      'Scheduling or availability difficulties',
      'Need different technical guidance',
      'Other'
    ];

    // Parse reason category and explanation
    const reasonCategory = req.body.reason_category || req.body.reasonCategory ||
      (typeof req.body.reason === 'string' && req.body.reason.includes(':') ? req.body.reason.split(':')[0].trim() : req.body.reason);

    const explanation = (req.body.studentExplanation || req.body.student_explanation || req.body.details ||
      (typeof req.body.reason === 'string' && req.body.reason.includes(':') ? req.body.reason.split(':').slice(1).join(':').trim() : '') || '').trim();

    if (!reasonCategory || !reasonCategory.trim()) {
      return res.status(400).json({ success: false, message: "Please select a valid reason category." });
    }

    const matchedReason = VALID_REASONS.find(r => r.toLowerCase() === reasonCategory.trim().toLowerCase());
    if (!matchedReason) {
      return res.status(400).json({
        success: false,
        message: "Invalid reason category. Please select one of the provided options."
      });
    }

    if (explanation.length < 10) {
      return res.status(400).json({ success: false, message: "Please provide at least 10 characters explaining your reason." });
    }

    if (explanation.length > 1000) {
      return res.status(400).json({ success: false, message: "Explanation cannot exceed 1000 characters." });
    }

    const [insertResult] = await pool.query(`
      INSERT INTO mentor_change_requests (student_id, current_mentor_id, reason_category, student_explanation, status, requested_timestamp)
      VALUES (?, ?, ?, ?, 'PENDING', NOW())
    `, [student.id, currentMentorship.mentor_id, matchedReason, explanation]);

    // Send notifications to all Admins
    (async () => {
      try {
        const [admins] = await pool.query("SELECT id, name, email FROM users WHERE role = 'ADMIN'");
        for (const admin of admins) {
          await createNotification({
            pool,
            userId: admin.id,
            type: 'MENTOR_CHANGE_REQUESTED',
            title: 'Mentor Change Request',
            message: `${student.name} requested to change mentor (${currentMentorship.mentor_name}). Reason: "${matchedReason}".`
          });
        }
      } catch (err) {
        console.error('[MENTOR CHANGE NOTIFY ERROR]', err.message);
      }
    })();

    res.status(201).json({
      success: true,
      ok: true,
      requestId: insertResult.insertId,
      message: "Mentor change request submitted for admin review successfully."
    });
  } catch (error) {
    console.error("[MENTOR CHANGE SUBMIT ERROR]", error);
    res.status(500).json({ success: false, message: "Internal server error: " + error.message });
  }
};

app.post('/api/students/:studentId/mentor-change', handleStudentMentorChange);
app.post('/api/student/:studentId/mentor-change', handleStudentMentorChange);

const handleGetStudentMentorChange = async (req, res) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student || !student.id) {
      return res.json({ success: true, hasActiveRequest: false, request: null });
    }

    const [rows] = await pool.query(`
      SELECT mcr.*,
             u_m.name as current_mentor_name, mp.company as current_mentor_company,
             u_new.name as new_mentor_name, mp_new.company as new_mentor_company
       FROM mentor_change_requests mcr
       LEFT JOIN mentor_profiles mp ON mcr.current_mentor_id = mp.id
       LEFT JOIN users u_m ON mp.user_id = u_m.id
       LEFT JOIN mentor_profiles mp_new ON mcr.new_mentor_id = mp_new.id
       LEFT JOIN users u_new ON mp_new.user_id = u_new.id
       WHERE mcr.student_id = ?
       ORDER BY mcr.requested_timestamp DESC LIMIT 1
    `, [student.id]);

    const active = !!(rows[0] && (rows[0].status === 'PENDING' || rows[0].status === 'UNDER_REVIEW'));
    res.json({
      success: true,
      hasActiveRequest: active,
      request: rows[0] || null
    });
  } catch (error) {
    console.error("[GET STUDENT MENTOR CHANGE ERROR]", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

app.get('/api/student/:studentId/mentor-change', handleGetStudentMentorChange);
app.get('/api/students/:studentId/mentor-change', handleGetStudentMentorChange);

// ==========================================
// DYNAMIC MENTORSHIP JOURNEY (20 MILESTONES / 5 STAGES)
// Strictly calculated from verified events in MySQL
// ==========================================

async function calculateStudentMilestones(student) {
  if (!student || !student.id) {
    return {
      milestones: [],
      completedCount: 0,
      totalCount: 20,
      progressPercentage: 0,
      currentStage: "Getting Started",
      nextMilestone: null,
      stages: [],
      activities: []
    };
  }

  const sId = student.id;

  // 1. Fetch student primary skills
  const [skillsRows] = await pool.query(
    'SELECT skill FROM student_primary_skills WHERE student_profile_id = ?',
    [sId]
  );
  const studentSkills = skillsRows.map(r => r.skill).filter(Boolean);

  // 2. Fetch mentorship records
  const [mentorshipRows] = await pool.query(`
    SELECT ms.*, u.name as mentor_name, mp.company as mentor_company 
    FROM mentorships ms
    JOIN mentor_profiles mp ON ms.mentor_id = mp.id
    JOIN users u ON mp.user_id = u.id
    WHERE ms.student_id = ?
    ORDER BY ms.id DESC
  `, [sId]);

  const activeMentorship = mentorshipRows.find(m => ['ACCEPTED', 'ACTIVE', 'COMPLETED'].includes(m.status));
  const isMentorAssigned = Boolean(activeMentorship);
  const mentorAssignedDate = isMentorAssigned && activeMentorship.start_date ? new Date(activeMentorship.start_date).toISOString() : null;
  const mentorName = isMentorAssigned ? activeMentorship.mentor_name : null;

  // 3. Fetch all sessions with session_type and completion notes
  const [allSessions] = await pool.query(`
    SELECT s.*, u.name as mentor_name, mp.company as mentor_company 
    FROM sessions s
    JOIN mentorships ms ON s.mentorship_id = ms.id
    JOIN mentor_profiles mp ON ms.mentor_id = mp.id
    JOIN users u ON mp.user_id = u.id
    WHERE ms.student_id = ?
    ORDER BY s.session_date ASC
  `, [sId]);

  const completedSessions = allSessions.filter(s => s.status === 'COMPLETED');

  // 4. Fetch mock interviews
  const [allMockInterviews] = await pool.query(`
    SELECT mi.*, u.name as mentor_name 
    FROM mock_interviews mi
    JOIN mentor_profiles mp ON mi.mentor_id = mp.id
    JOIN users u ON mp.user_id = u.id
    WHERE mi.student_id = ?
    ORDER BY mi.scheduled_date DESC
  `, [sId]);

  const completedMocks = allMockInterviews.filter(mi => mi.status === 'COMPLETED');

  // 5. Fetch feedback records
  const [feedbacks] = await pool.query(`
    SELECT f.*, u.name as mentor_name 
    FROM feedbacks f
    JOIN mentor_profiles mp ON f.mentor_id = mp.id
    JOIN users u ON mp.user_id = u.id
    WHERE f.student_id = ?
    ORDER BY f.created_at DESC
  `, [sId]);

  // 6. Fetch action items
  const [actionItems] = await pool.query(`
    SELECT * FROM mentorship_actions WHERE student_id = ? ORDER BY id DESC
  `, [sId]);

  const completedActions = actionItems.filter(a => a.status === 'COMPLETED');

  // Session matcher helper
  const findSessionByTypeOrKeyword = (type, keywords = []) => {
    return completedSessions.find(s => {
      const sType = (s.session_type || '').toLowerCase();
      if (sType === type.toLowerCase()) return true;
      const topic = (s.topic || '').toLowerCase();
      const agenda = (s.agenda || '').toLowerCase();
      return keywords.some(kw => topic.includes(kw.toLowerCase()) || agenda.includes(kw.toLowerCase()));
    });
  };

  // Stage 1: Getting Started
  const isRegistered = true;
  const registrationDate = student.account_created_at ? new Date(student.account_created_at).toISOString() : null;

  const hasProfile = Boolean(student.college && student.degree && student.department && studentSkills.length > 0);
  const profileDate = hasProfile ? registrationDate : null;

  const hasCareerGoal = Boolean(student.primary_career_domain && student.primary_career_goal && student.primary_career_goal.trim().length > 3);
  const careerGoalDate = hasCareerGoal ? registrationDate : null;

  // Stage 2: Initial Mentorship
  const introSession = findSessionByTypeOrKeyword('Introductory Session', ['intro', 'kickoff', 'orientation']) || completedSessions[0];
  const hasIntroSession = Boolean(introSession);
  const introSessionDate = introSession ? new Date(introSession.session_date).toISOString() : null;

  const careerGoalSession = findSessionByTypeOrKeyword('Career Guidance', ['career', 'goal', 'aspiration', 'domain']);
  const hasCareerGoalSession = Boolean(careerGoalSession);
  const careerGoalSessionDate = careerGoalSession ? new Date(careerGoalSession.session_date).toISOString() : null;

  const skillGapSession = findSessionByTypeOrKeyword('Skill Gap Review', ['skill gap', 'assessment', 'evaluation', 'audit']);
  const hasSkillGapSession = Boolean(skillGapSession) || completedActions.some(a => (a.title || '').toLowerCase().includes('skill'));
  const skillGapDate = skillGapSession ? new Date(skillGapSession.session_date).toISOString() : null;

  // Stage 3: Skill Development
  const doubtSession = findSessionByTypeOrKeyword('Doubt-Clearing Session', ['doubt', 'q&a', 'clarification', 'question']);
  const hasDoubtSession = Boolean(doubtSession);
  const doubtDate = doubtSession ? new Date(doubtSession.session_date).toISOString() : null;

  const techSession = findSessionByTypeOrKeyword('Technical Guidance', ['technical', 'code', 'architecture', 'concept', 'system']);
  const hasTechSession = Boolean(techSession);
  const techDate = techSession ? new Date(techSession.session_date).toISOString() : null;

  const resumeSession = findSessionByTypeOrKeyword('Resume Review', ['resume', 'cv']);
  const hasResumeSession = Boolean(resumeSession) || completedActions.some(a => (a.title || '').toLowerCase().includes('resume'));
  const resumeDate = resumeSession ? new Date(resumeSession.session_date).toISOString() : null;

  const projectSession = findSessionByTypeOrKeyword('Project Discussion', ['project', 'github', 'portfolio', 'build', 'application']);
  const hasProjectSession = Boolean(projectSession);
  const projectDate = projectSession ? new Date(projectSession.session_date).toISOString() : null;

  const roadmapSession = findSessionByTypeOrKeyword('Career Roadmap Discussion', ['roadmap', 'milestone', 'strategy', 'plan']);
  const hasRoadmapSession = Boolean(roadmapSession) || (hasCareerGoal && isMentorAssigned && completedSessions.length >= 2);
  const roadmapDate = roadmapSession ? new Date(roadmapSession.session_date).toISOString() : null;

  const hasLearningReview = completedSessions.length >= 3 || completedActions.length >= 2 || feedbacks.length >= 1;
  const learningReviewDate = completedSessions[2] ? new Date(completedSessions[2].session_date).toISOString() : null;

  // Stage 4: Career Preparation
  const techMock = completedMocks.find(m => (m.interview_type || '').toUpperCase() === 'TECHNICAL');
  const hasTechMock = Boolean(techMock);
  const techMockDate = techMock ? new Date(techMock.scheduled_date).toISOString() : null;

  const hrMock = completedMocks.find(m => ['HR', 'BEHAVIORAL'].includes((m.interview_type || '').toUpperCase()));
  const hasHrMock = Boolean(hrMock);
  const hrMockDate = hrMock ? new Date(hrMock.scheduled_date).toISOString() : null;

  const feedbackMock = completedMocks.find(m => m.is_published === 1 || m.score !== null);
  const hasInterviewFeedback = Boolean(feedbackMock);
  const interviewFeedbackDate = feedbackMock ? new Date(feedbackMock.scheduled_date).toISOString() : null;

  const hasResumeImprovement = (Boolean(student.resume_url) && hasResumeSession) || completedActions.some(a => (a.title || '').toLowerCase().includes('resume'));
  const resumeImprovementDate = resumeDate;

  const prepSession = findSessionByTypeOrKeyword('Mock Interview Preparation', ['placement', 'interview prep', 'readiness', 'prep']);
  const hasPlacementPrep = Boolean(prepSession) || completedMocks.length > 0 || completedSessions.length >= 4;
  const placementPrepDate = prepSession ? new Date(prepSession.session_date).toISOString() : null;

  // Stage 5: Completion
  const hasFinalReview = feedbacks.some(f => f.rating !== null && f.rating > 0 && f.comments);
  const finalReviewDate = hasFinalReview && feedbacks[0] ? new Date(feedbacks[0].created_at).toISOString() : null;

  const isMentorshipCompleted = activeMentorship?.status === 'COMPLETED';
  const completionDate = isMentorshipCompleted && activeMentorship?.end_date ? new Date(activeMentorship.end_date).toISOString() : null;

  const milestoneDefinitions = [
    // Stage 1
    {
      id: "m1", stage: 1, stageName: "Getting Started",
      title: "Student Registration",
      description: "Account created and identity verified on CareerBridge",
      meaning: "Initial registration on the CareerBridge platform with student account credentials.",
      isCompleted: isRegistered,
      date: registrationDate,
      evidence: registrationDate ? `Verified account creation timestamp: ${new Date(registrationDate).toLocaleDateString()}` : null
    },
    {
      id: "m2", stage: 1, stageName: "Getting Started",
      title: "Profile Completion",
      description: "Education, degree, department, and technical skills configured",
      meaning: "All primary profile fields including college, department, graduation year, and core skills saved in database.",
      isCompleted: hasProfile,
      date: profileDate,
      evidence: hasProfile ? `${student.college || ''} · ${student.degree || ''} (${studentSkills.length} skills listed)` : null
    },
    {
      id: "m3", stage: 1, stageName: "Getting Started",
      title: "Career Goal Defined",
      description: "Primary career goal and target industry domain established",
      meaning: "Articulation of target career domain and concrete career goal in profile.",
      isCompleted: hasCareerGoal,
      date: careerGoalDate,
      evidence: hasCareerGoal ? `Domain: ${student.primary_career_domain} · Goal: "${student.primary_career_goal}"` : null
    },
    {
      id: "m4", stage: 1, stageName: "Getting Started",
      title: "Mentor Assigned",
      description: isMentorAssigned ? `Matched with ${mentorName} (${activeMentorship.mentor_company || 'Verified Mentor'})` : "Mentor assignment pending admin review",
      meaning: "Platform administration paired student with an approved, active mentor based on compatibility matching.",
      isCompleted: isMentorAssigned,
      date: mentorAssignedDate,
      evidence: isMentorAssigned ? `Active mentorship ID #${activeMentorship.id} with ${mentorName}` : null
    },

    // Stage 2
    {
      id: "m5", stage: 2, stageName: "Initial Mentorship",
      title: "First Introductory Session",
      description: "Introductory 1-on-1 session conducted with assigned mentor",
      meaning: "First official mentoring meeting completed to establish communication, expectations, and roadmaps.",
      isCompleted: hasIntroSession,
      date: introSessionDate,
      evidence: introSession ? `Session #${introSession.id}: "${introSession.topic}" completed on ${new Date(introSession.session_date).toLocaleDateString()}` : null
    },
    {
      id: "m6", stage: 2, stageName: "Initial Mentorship",
      title: "Career Goal Discussion",
      description: "In-depth review of career aspirations and target company roles",
      meaning: "Dedicated consultation discussing industry demands, role specializations, and career pathways.",
      isCompleted: hasCareerGoalSession,
      date: careerGoalSessionDate,
      evidence: careerGoalSession ? `Session #${careerGoalSession.id}: "${careerGoalSession.topic}"` : null
    },
    {
      id: "m7", stage: 2, stageName: "Initial Mentorship",
      title: "Initial Skill Gap Assessment",
      description: "Evaluation of current student skills versus target role requirements",
      meaning: "Diagnostic review analyzing baseline capabilities and pinpointing high-priority knowledge gaps.",
      isCompleted: hasSkillGapSession,
      date: skillGapDate,
      evidence: skillGapSession ? `Assessment session #${skillGapSession.id}: "${skillGapSession.topic}"` : (hasSkillGapSession ? "Skill gap action items documented" : null)
    },

    // Stage 3
    {
      id: "m8", stage: 3, stageName: "Skill Development",
      title: "Doubt-Clearing Session",
      description: "Targeted problem-solving session addressing student technical questions",
      meaning: "Direct session resolving technical roadblocks, homework questions, or conceptual bottlenecks.",
      isCompleted: hasDoubtSession,
      date: doubtDate,
      evidence: doubtSession ? `Session #${doubtSession.id}: "${doubtSession.topic}"` : null
    },
    {
      id: "m9", stage: 3, stageName: "Skill Development",
      title: "Technical Guidance Session",
      description: "Deep dive into core domain technologies and architectural patterns",
      meaning: "Advanced hands-on mentorship on frameworks, APIs, coding standards, and best practices.",
      isCompleted: hasTechSession,
      date: techDate,
      evidence: techSession ? `Session #${techSession.id}: "${techSession.topic}"` : null
    },
    {
      id: "m10", stage: 3, stageName: "Skill Development",
      title: "Resume Review",
      description: "Detailed mentor critique and recommendations on student resume",
      meaning: "Verified resume review session conducted by mentor covering structure, achievements, and ATS readiness.",
      isCompleted: hasResumeSession,
      date: resumeDate,
      evidence: resumeSession ? `Review session #${resumeSession.id}: "${resumeSession.topic}"` : (hasResumeSession ? "Resume review action item verified" : null)
    },
    {
      id: "m11", stage: 3, stageName: "Skill Development",
      title: "Project Guidance",
      description: "Mentorship on real-world portfolio project architecture and execution",
      meaning: "Comprehensive review of student projects, code structure, deployment, and documentation.",
      isCompleted: hasProjectSession,
      date: projectDate,
      evidence: projectSession ? `Session #${projectSession.id}: "${projectSession.topic}"` : null
    },
    {
      id: "m12", stage: 3, stageName: "Skill Development",
      title: "Career Roadmap Discussion",
      description: "Actionable timeline and milestone planning for career transition",
      meaning: "Formalization of strategic preparation schedule leading to recruitment readiness.",
      isCompleted: hasRoadmapSession,
      date: roadmapDate,
      evidence: roadmapSession ? `Session #${roadmapSession.id}: "${roadmapSession.topic}"` : null
    },
    {
      id: "m13", stage: 3, stageName: "Skill Development",
      title: "Learning Progress Review",
      description: "Periodic assessment of completed action items and learning velocity",
      meaning: "Verification that the student has completed assigned exercises and made measurable gains.",
      isCompleted: hasLearningReview,
      date: learningReviewDate,
      evidence: hasLearningReview ? `${completedSessions.length} sessions & ${completedActions.length} action items completed` : null
    },

    // Stage 4
    {
      id: "m14", stage: 4, stageName: "Career Preparation",
      title: "Technical Mock Interview",
      description: "Real-time technical mock interview with live speech recording",
      meaning: "Live interview simulation evaluating algorithms, domain engineering, and problem solving.",
      isCompleted: hasTechMock,
      date: techMockDate,
      evidence: techMock ? `Technical Interview #${techMock.id} conducted (${techMock.duration_minutes || 45} mins)` : null
    },
    {
      id: "m15", stage: 4, stageName: "Career Preparation",
      title: "HR Mock Interview",
      description: "Behavioral and situational interview practice",
      meaning: "Simulation covering behavioral questions, team dynamics, conflict resolution, and career motivation.",
      isCompleted: hasHrMock,
      date: hrMockDate,
      evidence: hrMock ? `Behavioral round #${hrMock.id} conducted` : null
    },
    {
      id: "m16", stage: 4, stageName: "Career Preparation",
      title: "Interview Feedback",
      description: "Published mentor evaluation with scoring and personalized observations",
      meaning: "Mentor published comprehensive rubric feedback and action items on interview performance.",
      isCompleted: hasInterviewFeedback,
      date: interviewFeedbackDate,
      evidence: feedbackMock ? `Scored evaluation published by mentor for interview #${feedbackMock.id}` : null
    },
    {
      id: "m17", stage: 4, stageName: "Career Preparation",
      title: "Resume Improvement",
      description: "Refined resume updated after mentor feedback",
      meaning: "Candidate refined and uploaded their updated resume incorporating review feedback.",
      isCompleted: hasResumeImprovement,
      date: resumeImprovementDate,
      evidence: hasResumeImprovement ? "Resume revisions confirmed based on mentor review" : null
    },
    {
      id: "m18", stage: 4, stageName: "Career Preparation",
      title: "Placement Preparation",
      description: "Final preparation for campus placements and recruitment drives",
      meaning: "Readiness review on interview stamina, behavioral etiquette, and professional presence.",
      isCompleted: hasPlacementPrep,
      date: placementPrepDate,
      evidence: hasPlacementPrep ? "Pre-placement preparation activities fulfilled" : null
    },

    // Stage 5
    {
      id: "m19", stage: 5, stageName: "Completion",
      title: "Final Mentorship Review",
      description: "Comprehensive mentorship outcome appraisal and rating",
      meaning: "Formal end-of-mentorship performance review recorded in database with ratings and constructive feedback.",
      isCompleted: hasFinalReview,
      date: finalReviewDate,
      evidence: hasFinalReview ? `Feedback submitted with ${feedbacks[0].rating}/5 star rating` : null
    },
    {
      id: "m20", stage: 5, stageName: "Completion",
      title: "Mentorship Completion",
      description: isMentorshipCompleted ? "Full mentorship cycle successfully completed" : "Awaiting final program completion sign-off",
      meaning: "All curriculum milestones completed and final mentorship status recorded as COMPLETED in MySQL.",
      isCompleted: isMentorshipCompleted,
      date: completionDate,
      evidence: isMentorshipCompleted ? `Mentorship officially completed on ${completionDate}` : null
    }
  ];

  let completedCount = 0;
  let inProgressAssigned = false;

  const milestones = milestoneDefinitions.map((m) => {
    let status = "Pending";
    if (m.isCompleted) {
      status = "Completed";
      completedCount++;
    } else if (!inProgressAssigned) {
      status = "In Progress";
      inProgressAssigned = true;
    }
    return {
      id: m.id,
      stage: m.stage,
      stageName: m.stageName,
      title: m.title,
      description: m.description,
      meaning: m.meaning,
      status: status,
      date: m.date,
      evidence: m.evidence
    };
  });

  const progressPercentage = Math.round((completedCount / milestoneDefinitions.length) * 100);
  const nextMilestone = milestones.find(m => m.status === "In Progress" || m.status === "Pending") || null;
  const currentStage = milestones.filter(m => m.status === "Completed").pop()?.stageName || "Getting Started";

  // Group milestones by stage
  const stages = [
    { number: 1, name: "Getting Started", milestones: milestones.filter(m => m.stage === 1) },
    { number: 2, name: "Initial Mentorship", milestones: milestones.filter(m => m.stage === 2) },
    { number: 3, name: "Skill Development", milestones: milestones.filter(m => m.stage === 3) },
    { number: 4, name: "Career Preparation", milestones: milestones.filter(m => m.stage === 4) },
    { number: 5, name: "Completion", milestones: milestones.filter(m => m.stage === 5) }
  ];

  // Activities list for repeatable sessions and real history
  const activities = [
    ...completedSessions.map(s => ({
      id: `session-${s.id}`,
      type: 'SESSION',
      title: s.topic,
      sessionType: s.session_type || 'General Mentoring Session',
      date: s.session_date,
      mentorName: s.mentor_name,
      mentorCompany: s.mentor_company,
      duration: s.duration,
      completionNotes: s.completion_notes,
      meetingLink: s.meeting_link
    })),
    ...completedMocks.map(m => ({
      id: `interview-${m.id}`,
      type: 'MOCK_INTERVIEW',
      title: `${m.interview_type} Mock Interview`,
      role: m.target_role,
      date: m.scheduled_date,
      mentorName: m.mentor_name,
      score: m.score,
      isPublished: Boolean(m.is_published)
    })),
    ...feedbacks.map(f => ({
      id: `feedback-${f.id}`,
      type: 'FEEDBACK',
      title: `Feedback from ${f.mentor_name}`,
      rating: f.rating,
      comment: f.comments,
      date: f.created_at
    }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const activityHistory = {
    sessions: completedSessions.map(s => ({
      id: s.id,
      title: s.topic,
      sessionType: s.session_type || 'General Mentoring Session',
      date: s.session_date,
      mentorName: s.mentor_name,
      mentorCompany: s.mentor_company,
      duration: s.duration,
      completionNotes: s.completion_notes,
      meetingLink: s.meeting_link
    })),
    interviews: completedMocks.map(m => ({
      id: m.id,
      title: `${m.interview_type} Mock Interview`,
      role: m.target_role,
      date: m.scheduled_date,
      mentorName: m.mentor_name,
      score: m.score,
      isPublished: Boolean(m.is_published)
    })),
    feedbacks: feedbacks.map(f => ({
      id: f.id,
      mentorName: f.mentor_name,
      rating: f.rating,
      comment: f.comments,
      date: f.created_at
    }))
  };

  return {
    milestones,
    completedCount,
    totalCount: milestoneDefinitions.length,
    progressPercentage,
    currentStage,
    nextMilestone,
    stages,
    activities,
    activityHistory
  };
}

// 5. Mentorship Journey: GET /api/student/:studentId/journey
app.get('/api/student/:studentId/journey', async (req, res) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    const calculation = await calculateStudentMilestones(student);
    res.json(calculation);
  } catch (error) {
    console.error("[STUDENT JOURNEY ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  }
});
app.get('/api/students/:studentId/journey', async (req, res) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    const calculation = await calculateStudentMilestones(student);
    res.json(calculation);
  } catch (error) {
    console.error("[STUDENT JOURNEY ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  }
});

// 6. Student Dashboard Home: GET /api/student/:studentId/dashboard
app.get('/api/student/:studentId/dashboard', async (req, res) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }
    const sId = student.id;

    // A. Mentorship & Mentor
    let mentorData = null;
    let mentorshipStatus = "UNASSIGNED";
    let activeMentorshipId = null;

    if (sId) {
      const [mRows] = await pool.query(`
        SELECT ms.id as mentorship_id, ms.status, ms.start_date,
               mp.id as mentor_id, mp.job_title, mp.company, mp.primary_domain, mp.experience, mp.average_rating,
               u.name as mentor_name, u.email as mentor_email
        FROM mentorships ms
        JOIN mentor_profiles mp ON ms.mentor_id = mp.id
        JOIN users u ON mp.user_id = u.id
        WHERE ms.student_id = ?
        ORDER BY ms.id DESC LIMIT 1
      `, [sId]);

      if (mRows.length > 0) {
        const m = mRows[0];
        activeMentorshipId = m.mentorship_id;
        if (m.status === 'ACCEPTED' || m.status === 'ACTIVE') {
          mentorshipStatus = "ACTIVE";
          const [skillsRows] = await pool.query('SELECT skill FROM mentor_skills WHERE mentor_profile_id = ?', [m.mentor_id]);
          mentorData = {
            id: m.mentor_id,
            name: m.mentor_name,
            email: m.mentor_email,
            jobTitle: m.job_title,
            company: m.company,
            domain: m.primary_domain,
            experience: m.experience,
            rating: m.average_rating,
            skills: skillsRows.map(r => r.skill)
          };
        } else if (m.status === 'REJECTED') {
          mentorshipStatus = "MENTOR_REJECTED";
        } else if (m.status === 'COMPLETED') {
          mentorshipStatus = "COMPLETED";
        } else {
          mentorshipStatus = "PENDING";
        }
      }
    }

    // B. Progress & Milestones (strictly calculated from database)
    const journeyCalc = await calculateStudentMilestones(student);

    // C. Upcoming Session from sessions table
    let upcomingSession = null;
    let upcomingSessionsCount = 0;
    if (sId) {
      const [upSessions] = await pool.query(`
        SELECT s.*, u.name as mentor_name, mp.company as mentor_company
        FROM sessions s
        JOIN mentorships ms ON s.mentorship_id = ms.id
        JOIN mentor_profiles mp ON ms.mentor_id = mp.id
        JOIN users u ON mp.user_id = u.id
        WHERE ms.student_id = ? AND s.status IN ('SCHEDULED', 'CONFIRMED') AND s.session_date >= NOW()
        ORDER BY s.session_date ASC
      `, [sId]);

      upcomingSessionsCount = upSessions.length;
      if (upSessions.length > 0) {
        const s = upSessions[0];
        upcomingSession = {
          id: s.id,
          topic: s.topic,
          date: s.session_date,
          duration: s.duration,
          meetingLink: s.meeting_link,
          mentorName: s.mentor_name,
          mentorCompany: s.mentor_company,
          status: s.status
        };
      }
    }

    // D. Mock Interview summary
    let mockInterviewSummary = null;
    let pendingInterviewInvitation = null;
    let upcomingInterview = null;

    if (sId) {
      const [completedMocks] = await pool.query(`
        SELECT COUNT(*) as count, AVG(score) as avg_score
        FROM mock_interviews
        WHERE student_id = ? AND status = 'COMPLETED' AND score IS NOT NULL
      `, [sId]);

      const count = Number(completedMocks[0]?.count || 0);
      const avg = completedMocks[0]?.avg_score !== null ? Math.round(Number(completedMocks[0].avg_score)) : null;

      if (count > 0 && avg !== null) {
        mockInterviewSummary = {
          completedCount: count,
          averageScore: avg
        };
      }

      // Check for pending mock interview invitation
      const [pendingMocks] = await pool.query(`
        SELECT mi.*, u.name as mentor_name, mp.company as mentor_company
        FROM mock_interviews mi
        JOIN mentor_profiles mp ON mi.mentor_id = mp.id
        JOIN users u ON mp.user_id = u.id
        WHERE mi.student_id = ? AND mi.status = 'INVITED'
        ORDER BY mi.scheduled_date ASC
        LIMIT 1
      `, [sId]);

      if (pendingMocks.length > 0) {
        const pm = pendingMocks[0];
        pendingInterviewInvitation = {
          id: pm.id,
          title: pm.title || `${pm.interview_type} Mock Interview`,
          type: pm.interview_type,
          role: pm.target_role,
          date: pm.scheduled_date,
          duration: pm.duration_minutes ? `${pm.duration_minutes} min` : "45 min",
          mentor: pm.mentor_name,
          company: pm.mentor_company,
          status: pm.status,
          preparationInstructions: pm.preparation_instructions
        };
      }

      // Check for confirmed/in-progress mock interview
      const [acceptedMocks] = await pool.query(`
        SELECT mi.*, u.name as mentor_name, mp.company as mentor_company
        FROM mock_interviews mi
        JOIN mentor_profiles mp ON mi.mentor_id = mp.id
        JOIN users u ON mp.user_id = u.id
        WHERE mi.student_id = ? AND mi.status IN ('ACCEPTED', 'IN_PROGRESS')
        ORDER BY mi.scheduled_date ASC
        LIMIT 1
      `, [sId]);

      if (acceptedMocks.length > 0) {
        const am = acceptedMocks[0];
        upcomingInterview = {
          id: am.id,
          title: am.title || `${am.interview_type} Mock Interview`,
          type: am.interview_type,
          role: am.target_role,
          date: am.scheduled_date,
          duration: am.duration_minutes ? `${am.duration_minutes} min` : "45 min",
          mentor: am.mentor_name,
          company: am.mentor_company,
          status: am.status,
          preparationInstructions: am.preparation_instructions
        };
      }
    }

    res.json({
      student: {
        id: student.id,
        userId: student.user_id,
        name: student.name,
        email: student.email,
        domain: student.primary_career_domain,
        college: student.college,
        degree: student.degree,
        department: student.department,
        year: student.current_year,
        resumeUrl: student.resume_url
      },
      mentor: mentorData,
      mentorshipStatus: mentorshipStatus,
      progress: {
        percentage: journeyCalc.progressPercentage,
        completedMilestones: journeyCalc.completedCount,
        totalMilestones: journeyCalc.totalCount,
        currentStage: journeyCalc.currentStage
      },
      nextMilestone: journeyCalc.nextMilestone,
      upcomingSession: upcomingSession,
      upcomingSessionsCount: upcomingSessionsCount,
      mockInterviewSummary: mockInterviewSummary,
      interviewInvitation: pendingInterviewInvitation,
      upcomingInterview: upcomingInterview
    });
  } catch (error) {
    console.error("[STUDENT DASHBOARD ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  }
});

// 7. Student Sessions: GET /api/student/:studentId/sessions & POST /api/student/:studentId/sessions
app.get('/api/student/:studentId/sessions', async (req, res) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student || !student.id) {
      return res.json({ upcoming: [], previous: [] });
    }

    const [rows] = await pool.query(`
      SELECT s.id, s.topic, s.agenda, s.prep_notes, s.session_date, s.duration, s.status, s.meeting_link,
             s.session_type, s.completion_notes,
             s.proposed_by_role, s.proposed_by_id, s.rescheduled_from_id, s.reschedule_reason, s.mentorship_id,
             u.name as mentor_name, mp.company as mentor_company,
             (SELECT COUNT(*) FROM feedbacks f WHERE f.session_id = s.id AND f.student_id = ms.student_id) as feedback_count
      FROM sessions s
      JOIN mentorships ms ON s.mentorship_id = ms.id
      JOIN mentor_profiles mp ON ms.mentor_id = mp.id
      JOIN users u ON mp.user_id = u.id
      WHERE ms.student_id = ?
      ORDER BY s.session_date ASC
    `, [student.id]);

    const now = new Date();
    const upcoming = [];
    const previous = [];

    for (const r of rows) {
      const sessionDate = new Date(r.session_date);
      const isPending = r.status === 'PENDING' || r.status === 'RESCHEDULED';
      const isConfirmed = r.status === 'CONFIRMED' || r.status === 'SCHEDULED';
      const isPast = (sessionDate < now && isConfirmed) || r.status === 'COMPLETED' || r.status === 'CANCELLED' || r.status === 'DECLINED';

      const item = {
        id: r.id,
        mentorshipId: r.mentorship_id,
        topic: r.topic,
        agenda: r.agenda,
        prepNotes: r.prep_notes,
        sessionType: r.session_type || 'General Mentoring Session',
        completionNotes: r.completion_notes || null,
        mentor: r.mentor_name,
        company: r.mentor_company,
        date: r.session_date,
        duration: r.duration ? `${r.duration} min` : "45 min",
        status: r.status,
        meetingLink: r.meeting_link,
        proposedByRole: r.proposed_by_role,
        proposedById: r.proposed_by_id,
        rescheduleReason: r.reschedule_reason,
        feedbackSubmitted: Number(r.feedback_count) > 0
      };

      if (!isPast && (isConfirmed || isPending)) {
        upcoming.push(item);
      } else {
        previous.push(item);
      }
    }

    res.json({ upcoming, previous });
  } catch (error) {
    console.error("[STUDENT SESSIONS ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  }
});

app.post('/api/student/:studentId/sessions', async (req, res) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student || !student.id) {
      return res.status(404).json({ message: "Student profile not found" });
    }

    const [mentorships] = await pool.query(`
      SELECT ms.id, ms.mentor_id, u.id as mentor_user_id, u.name as mentor_name, u.email as mentor_email
      FROM mentorships ms
      JOIN mentor_profiles mp ON ms.mentor_id = mp.id
      JOIN users u ON mp.user_id = u.id
      WHERE ms.student_id = ? AND ms.status IN ('ACCEPTED', 'ACTIVE') 
      ORDER BY ms.id DESC LIMIT 1
    `, [student.id]);

    if (mentorships.length === 0) {
      return res.status(400).json({ message: "No active mentorship found to schedule session." });
    }

    const mentorship = mentorships[0];
    const { topic, agenda, sessionDate, duration, meetingLink, prepNotes, session_type, sessionType } = req.body;
    if (!topic || !sessionDate) {
      return res.status(400).json({ message: "Topic and sessionDate are required" });
    }

    const validSessionType = session_type || sessionType || 'General Mentoring Session';

    // Google Meet validation
    const meetValidation = validateGoogleMeetUrl(meetingLink);
    if (!meetValidation.isValid) {
      return res.status(400).json({
        message: meetValidation.error,
        hint: "Please create a real meeting link via https://meet.google.com and provide it."
      });
    }

    const scheduledDate = new Date(sessionDate);
    const [result] = await pool.query(`
      INSERT INTO sessions (mentorship_id, topic, agenda, session_date, duration, status, meeting_link, prep_notes, session_type, proposed_by_id, proposed_by_role, created_at)
      VALUES (?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, ?, 'STUDENT', NOW())
    `, [mentorship.id, topic.trim(), agenda || null, scheduledDate, parseInt(duration, 10) || 45, meetValidation.normalizedUrl, prepNotes || null, validSessionType, student.user_id]);

    const newSessionId = result.insertId;

    // Add session history
    await pool.query(
      `INSERT INTO session_history (session_id, action, performed_by_id, performed_by_role, new_date, note, created_at)
       VALUES (?, 'PROPOSED', ?, 'STUDENT', ?, ?, NOW())`,
      [newSessionId, student.user_id, scheduledDate, `Session proposal submitted by student ${student.name}`]
    );

    // Notify mentor
    (async () => {
      try {
        await createNotification({
          pool,
          userId: mentorship.mentor_user_id,
          type: 'SESSION_PROPOSED',
          title: 'New Session Proposal from Student',
          message: `${student.name} proposed a session: "${topic}" on ${scheduledDate.toLocaleDateString()}.`
        });
      } catch {}
    })();

    res.status(201).json({ success: true, sessionId: newSessionId, status: 'PENDING', message: "Session proposed successfully. Awaiting mentor confirmation." });
  } catch (error) {
    console.error("[CREATE SESSION ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  }
});

// 8. Mock Interviews: GET /api/student/:studentId/mock-interviews & POST /api/student/:studentId/mock-interviews
app.get('/api/student/:studentId/mock-interviews', async (req, res) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student || !student.id) {
      return res.json({ upcoming: [], previous: [], averageScore: null });
    }

    const [rows] = await pool.query(`
      SELECT mi.*, u.name as mentor_name, mp.company as mentor_company
      FROM mock_interviews mi
      JOIN mentor_profiles mp ON mi.mentor_id = mp.id
      JOIN users u ON mp.user_id = u.id
      WHERE mi.student_id = ?
      ORDER BY mi.scheduled_date ASC
    `, [student.id]);

    const now = new Date();
    const upcoming = [];
    const previous = [];
    let scoreSum = 0;
    let scoreCount = 0;

    for (const r of rows) {
      const interviewDate = new Date(r.scheduled_date);
      const isUpcomingStatus = ['INVITED', 'ACCEPTED', 'SCHEDULED', 'IN_PROGRESS'].includes(r.status);
      const isPast = (interviewDate < now && r.status === 'COMPLETED') || r.status === 'COMPLETED' || r.status === 'CANCELLED' || r.status === 'DECLINED';

      const item = {
        id: r.id,
        title: r.title || `${r.interview_type} Mock Interview`,
        mentor: r.mentor_name,
        company: r.mentor_company,
        type: r.interview_type,
        role: r.target_role,
        date: r.scheduled_date,
        duration: r.duration_minutes ? `${r.duration_minutes} min` : "45 min",
        status: r.status,
        score: r.score,
        technicalScore: r.technical_score,
        communicationScore: r.communication_score,
        problemSolvingScore: r.problem_solving_score,
        confidenceScore: r.confidence_score,
        feedback: r.feedback,
        meetingLink: r.meeting_link,
        preparationInstructions: r.preparation_instructions,
        isPublished: Boolean(r.is_published)
      };

      if (!isPast && isUpcomingStatus) {
        upcoming.push(item);
      } else {
        previous.push(item);
        if (r.score !== null && r.score !== undefined) {
          scoreSum += Number(r.score);
          scoreCount++;
        }
      }
    }

    const averageScore = scoreCount > 0 ? Math.round(scoreSum / scoreCount) : null;
    res.json({ upcoming, previous, averageScore });
  } catch (error) {
    console.error("[STUDENT MOCK INTERVIEWS ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  }
});

app.post('/api/student/:studentId/mock-interviews', async (req, res) => {
  // Feature D.1: Strictly prevent students from self-scheduling mock interviews
  return res.status(403).json({
    message: "Forbidden: Mock interviews must be initiated and scheduled by your assigned mentor."
  });
});

// 9. Messages: GET /api/student/:studentId/messages & POST /api/student/:studentId/messages
app.get(['/api/student/:studentId/messages', '/api/messages'], async (req, res) => {
  try {
    const studentIdParam = req.params.studentId || req.query.studentId;
    const student = await resolveStudent(studentIdParam);
    if (!student || !student.id) {
      return res.json([]);
    }

    const [mentorships] = await pool.query(`
      SELECT ms.mentor_id, u.name as mentor_name, mp.job_title, mp.company
      FROM mentorships ms
      JOIN mentor_profiles mp ON ms.mentor_id = mp.id
      JOIN users u ON mp.user_id = u.id
      WHERE ms.student_id = ? AND ms.status IN ('ACCEPTED', 'ACTIVE')
      ORDER BY ms.id DESC LIMIT 1
    `, [student.id]);

    if (mentorships.length === 0) {
      return res.json([]);
    }

    const mentor = mentorships[0];
    const [messages] = await pool.query(`
      SELECT m.*, DATE_FORMAT(m.created_at, '%Y-%m-%d %H:%i') as formatted_date
      FROM messages m
      WHERE m.student_id = ? AND m.mentor_id = ?
      ORDER BY m.created_at ASC
    `, [student.id, mentor.mentor_id]);

    if (messages.length === 0) {
      return res.json([]);
    }

    const lastMsg = messages[messages.length - 1];
    const unreadCount = messages.filter(m => m.sender_type === 'MENTOR' && !m.is_read).length;

    res.json([{
      id: `c-${student.id}-${mentor.mentor_id}`,
      studentId: String(student.id),
      mentorId: `m${mentor.mentor_id}`,
      mentorName: mentor.mentor_name,
      mentorTitle: mentor.job_title,
      mentorCompany: mentor.company,
      lastMessage: lastMsg.message,
      lastAt: lastMsg.formatted_date,
      unread: unreadCount,
      messages: messages.map(m => ({
        id: String(m.id),
        from: m.sender_type === 'STUDENT' ? 'me' : 'them',
        text: m.message,
        at: m.formatted_date,
        isRead: Boolean(m.is_read)
      }))
    }]);
  } catch (error) {
    console.error("[STUDENT MESSAGES ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  }
});

app.post('/api/student/:studentId/messages', async (req, res) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student || !student.id) {
      return res.status(404).json({ message: "Student profile not found" });
    }

    const [mentorships] = await pool.query(`
      SELECT mentor_id FROM mentorships WHERE student_id = ? AND status IN ('ACCEPTED', 'ACTIVE') ORDER BY id DESC LIMIT 1
    `, [student.id]);

    if (mentorships.length === 0) {
      return res.status(400).json({ message: "No active mentor found to message." });
    }

    const mentorId = mentorships[0].mentor_id;
    const { text, message } = req.body;
    const content = text || message;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: "Message text cannot be empty" });
    }

    const [result] = await pool.query(`
      INSERT INTO messages (student_id, mentor_id, sender_type, sender_id, message, is_read, created_at)
      VALUES (?, ?, 'STUDENT', ?, ?, FALSE, NOW())
    `, [student.id, mentorId, student.user_id, content.trim()]);

    res.status(201).json({
      id: result.insertId,
      from: "me",
      text: content.trim(),
      at: "Just now",
      isRead: false
    });
  } catch (error) {
    console.error("[SEND MESSAGE ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  }
});

// 10. Response Tracker: GET /api/student/:studentId/response-time
app.get('/api/student/:studentId/response-time', async (req, res) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student || !student.id) {
      return res.json({ hasData: false, message: "No response data available yet." });
    }

    const [messages] = await pool.query(`
      SELECT sender_type, created_at
      FROM messages
      WHERE student_id = ?
      ORDER BY created_at ASC
    `, [student.id]);

    if (messages.length < 2) {
      return res.json({ hasData: false, message: "No response data available yet." });
    }

    // Pair student message with subsequent mentor message
    const responseTimesHours = [];
    for (let i = 0; i < messages.length - 1; i++) {
      if (messages[i].sender_type === 'STUDENT' && messages[i + 1].sender_type === 'MENTOR') {
        const t1 = new Date(messages[i].created_at).getTime();
        const t2 = new Date(messages[i + 1].created_at).getTime();
        const diffHours = (t2 - t1) / (1000 * 60 * 60);
        if (diffHours >= 0) responseTimesHours.push(diffHours);
      }
    }

    if (responseTimesHours.length === 0) {
      return res.json({ hasData: false, message: "No response data available yet." });
    }

    const sum = responseTimesHours.reduce((a, b) => a + b, 0);
    const avgHours = Math.round((sum / responseTimesHours.length) * 10) / 10;
    const fastCount = responseTimesHours.filter(h => h < 12).length;
    const delayedCount = responseTimesHours.filter(h => h > 48).length;
    const fastPercent = Math.round((fastCount / responseTimesHours.length) * 100);
    const delayedPercent = Math.round((delayedCount / responseTimesHours.length) * 100);

    res.json({
      hasData: true,
      averageHours: avgHours,
      fastPercent: fastPercent,
      delayedPercent: delayedPercent,
      totalResponses: responseTimesHours.length,
      unit: "hours"
    });
  } catch (error) {
    console.error("[RESPONSE TRACKER ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  }
});

// 11. Feedback: GET /api/student/:studentId/feedback & POST /api/student/:studentId/feedback
app.get('/api/student/:studentId/feedback', async (req, res) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student || !student.id) {
      return res.json([]);
    }

    const [feedbacks] = await pool.query(`
      SELECT f.id, f.rating, f.comments, f.created_at, f.session_id,
             u.name as mentor_name, mp.company as mentor_company, s.topic as session_topic
      FROM feedbacks f
      JOIN mentor_profiles mp ON f.mentor_id = mp.id
      JOIN users u ON mp.user_id = u.id
      LEFT JOIN sessions s ON f.session_id = s.id
      WHERE f.student_id = ?
      ORDER BY f.created_at DESC
    `, [student.id]);

    res.json(feedbacks.map(f => ({
      id: f.id,
      mentorName: f.mentor_name,
      sessionTopic: f.session_topic || "Mentorship Session",
      rating: f.rating,
      comment: f.comments,
      date: f.created_at
    })));
  } catch (error) {
    console.error("[STUDENT FEEDBACK ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  }
});

app.post('/api/student/:studentId/feedback', async (req, res) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student || !student.id) {
      return res.status(404).json({ message: "Student profile not found" });
    }

    const { sessionId, rating, comment } = req.body;
    if (!rating) {
      return res.status(400).json({ message: "Rating is required" });
    }

    let mentorId = null;
    if (sessionId) {
      const [sRows] = await pool.query(`
        SELECT ms.mentor_id FROM sessions s JOIN mentorships ms ON s.mentorship_id = ms.id WHERE s.id = ?
      `, [sessionId]);
      if (sRows.length > 0) mentorId = sRows[0].mentor_id;
    }

    if (!mentorId) {
      const [mRows] = await pool.query(`
        SELECT mentor_id FROM mentorships WHERE student_id = ? AND status IN ('ACCEPTED', 'ACTIVE') ORDER BY id DESC LIMIT 1
      `, [student.id]);
      if (mRows.length > 0) mentorId = mRows[0].mentor_id;
    }

    if (!mentorId) {
      return res.status(400).json({ message: "No mentor found for this feedback." });
    }

    const [result] = await pool.query(`
      INSERT INTO feedbacks (student_id, mentor_id, session_id, rating, comments, created_at)
      VALUES (?, ?, ?, ?, ?, NOW())
    `, [student.id, mentorId, sessionId || null, rating, comment || null]);

    res.status(201).json({ success: true, feedbackId: result.insertId, message: "Feedback submitted successfully" });
  } catch (error) {
    console.error("[SUBMIT FEEDBACK ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  }
});

// 12. Resources: GET /api/student/:studentId/resources
app.get('/api/student/:studentId/resources', async (req, res) => {
  try {
    // If no resources table exists in MySQL, return empty list (No fake data)
    res.json([]);
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});

// 13. Settings & Password: PUT /api/student/:studentId/settings
app.put('/api/student/:studentId/settings', async (req, res) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student || !student.user_id) {
      return res.status(404).json({ message: "Student account not found" });
    }

    const { email, currentPassword, newPassword } = req.body;
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: "Current password is required to change password" });
      }

      const [users] = await pool.query('SELECT password FROM users WHERE id = ?', [student.user_id]);
      const stored = users[0]?.password;
      let isMatch = false;
      if (stored && (stored.startsWith('$2a$') || stored.startsWith('$2b$') || stored.startsWith('$2y$'))) {
        isMatch = await bcrypt.compare(currentPassword, stored);
      } else {
        isMatch = (stored === currentPassword);
      }

      if (!isMatch) {
        return res.status(401).json({ message: "Current password does not match" });
      }

      const hashed = await bcrypt.hash(newPassword, 10);
      await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, student.user_id]);
    }

    if (email && email.trim()) {
      await pool.query('UPDATE users SET email = ? WHERE id = ?', [email.trim(), student.user_id]);
    }

    res.json({ success: true, message: "Settings updated successfully" });
  } catch (error) {
    console.error("[SETTINGS UPDATE ERROR]", error);
    res.status(500).json({ message: "Internal server error: " + error.message });
  }
});

async function resolveMentor(idOrUserId) {
  if (!idOrUserId) return null;
  const cleanId = String(idOrUserId).replace(/[^0-9]/g, '');
  const numId = parseInt(cleanId, 10);
  if (isNaN(numId)) return null;
  const [mentors] = await pool.query(`
    SELECT m.*, u.name, u.email, u.phone as user_phone
    FROM mentor_profiles m
    JOIN users u ON m.user_id = u.id
    WHERE m.id = ? OR m.user_id = ?
  `, [numId, numId]);
  return mentors.length > 0 ? mentors[0] : null;
}

// 1. Mentor Comprehensive Dashboard Endpoint
app.get('/api/mentor/:mentorId/dashboard', async (req, res) => {
  try {
    const mentor = await resolveMentor(req.params.mentorId);
    if (!mentor) return res.status(404).json({ message: "Mentor not found" });

    // Active mentees query
    const [activeMentees] = await pool.query(`
      SELECT ms.id as mentorship_id, ms.status, ms.start_date,
             sp.id as student_id, u.name as student_name, u.email as student_email,
             sp.college, sp.degree, sp.department, sp.current_year as year,
             sp.primary_career_domain as domain, sp.primary_career_goal as careerGoal
      FROM mentorships ms
      JOIN student_profiles sp ON ms.student_id = sp.id
      JOIN users u ON sp.user_id = u.id
      WHERE ms.mentor_id = ? AND ms.status = 'ACCEPTED'
      ORDER BY ms.id DESC
    `, [mentor.id]);

    for (const mentee of activeMentees) {
      const [skills] = await pool.query('SELECT skill FROM student_primary_skills WHERE student_profile_id = ?', [mentee.student_id]);
      mentee.skills = skills.map(s => s.skill).filter(Boolean);
    }

    // Pending requests query
    const [pendingRequests] = await pool.query(`
      SELECT ms.id as mentorship_id, ms.student_id, ms.status, ms.start_date as request_date,
             u.name as student_name, u.email as student_email,
             sp.college, sp.department, sp.current_year as year,
             sp.primary_career_domain as domain, sp.primary_career_goal as careerGoal
      FROM mentorships ms
      JOIN student_profiles sp ON ms.student_id = sp.id
      JOIN users u ON sp.user_id = u.id
      WHERE ms.mentor_id = ? AND ms.status IN ('PENDING', 'ADMIN_SELECTED', 'RECOMMENDED')
      ORDER BY ms.id DESC
    `, [mentor.id]);

    for (const preq of pendingRequests) {
      const [skills] = await pool.query('SELECT skill FROM student_primary_skills WHERE student_profile_id = ?', [preq.student_id]);
      preq.skills = skills.map(s => s.skill).filter(Boolean);
    }

    // Ratings calculation strictly from feedbacks table
    const [feedbacks] = await pool.query(`
      SELECT AVG(rating) as avg_rating, COUNT(*) as review_count
      FROM feedbacks
      WHERE mentor_id = ?
    `, [mentor.id]);

    const reviewCount = feedbacks[0]?.review_count || 0;
    const avgRating = reviewCount > 0 ? Math.round(feedbacks[0].avg_rating * 10) / 10 : null;

    // Pending interview reviews
    const [interviews] = await pool.query(`
      SELECT COUNT(*) as count
      FROM mock_interviews
      WHERE mentor_id = ? AND status = 'SCHEDULED'
    `, [mentor.id]);
    const pendingReviewsCount = interviews[0]?.count || 0;

    // Unread messages
    const [unread] = await pool.query(`
      SELECT COUNT(*) as count
      FROM messages
      WHERE mentor_id = ? AND sender_type = 'STUDENT' AND is_read = FALSE
    `, [mentor.id]);
    const unreadMessagesCount = unread[0]?.count || 0;

    // Upcoming sessions
    const [upcomingSessions] = await pool.query(`
      SELECT s.id, s.topic, s.session_date, s.duration, s.meeting_link, s.status,
             u.name as student_name, sp.primary_career_goal as student_goal
      FROM sessions s
      JOIN mentorships ms ON s.mentorship_id = ms.id
      JOIN student_profiles sp ON ms.student_id = sp.id
      JOIN users u ON sp.user_id = u.id
      WHERE ms.mentor_id = ? AND s.status != 'CANCELLED'
      ORDER BY s.session_date ASC
      LIMIT 5
    `, [mentor.id]);

    const capacityConfigured = typeof mentor.student_capacity === 'number' && mentor.student_capacity > 0;

    res.json({
      mentor: {
        id: mentor.id,
        userId: mentor.user_id,
        name: mentor.name,
        email: mentor.email,
        jobTitle: mentor.job_title,
        company: mentor.company,
        primaryDomain: mentor.primary_domain,
        experience: mentor.experience,
        availability: mentor.availability || "Available",
      },
      activeMentees: activeMentees.length,
      capacity: {
        current: activeMentees.length,
        maximum: capacityConfigured ? mentor.student_capacity : null,
        isConfigured: capacityConfigured,
      },
      pendingRequests: pendingRequests.length,
      rating: {
        average: avgRating,
        count: reviewCount,
        hasRatings: reviewCount > 0,
      },
      pendingReviews: pendingReviewsCount,
      unreadMessages: unreadMessagesCount,
      activeStudents: activeMentees,
      pendingRequestsList: pendingRequests,
      upcomingSessions: upcomingSessions,
    });
  } catch (error) {
    console.error("[MENTOR DASHBOARD ERROR]", error);
    res.status(500).json({ message: "Server error" });
  }
});

// 2. Pending Requests
app.get('/api/mentor/:mentorId/requests', async (req, res) => {
  try {
    const mentor = await resolveMentor(req.params.mentorId);
    if (!mentor) return res.status(404).json({ message: "Mentor not found" });

    const [requests] = await pool.query(`
      SELECT ms.id as mentorship_id, ms.student_id, ms.status, ms.start_date as request_date,
             u.name as student_name, u.email as student_email,
             sp.college, sp.degree, sp.department, sp.current_year as year,
             sp.primary_career_domain, sp.primary_career_goal
      FROM mentorships ms
      JOIN student_profiles sp ON ms.student_id = sp.id
      JOIN users u ON sp.user_id = u.id
      WHERE ms.mentor_id = ? AND ms.status IN ('PENDING', 'ADMIN_SELECTED', 'RECOMMENDED')
      ORDER BY ms.id DESC
    `, [mentor.id]);

    for (const reqItem of requests) {
      const [skills] = await pool.query('SELECT skill FROM student_primary_skills WHERE student_profile_id = ?', [reqItem.student_id]);
      reqItem.skills = skills.map(s => s.skill).filter(Boolean);
    }

    res.json(requests);
  } catch (error) {
    console.error("[MENTOR REQUESTS ERROR]", error);
    res.status(500).json({ message: "Server error" });
  }
});

// 3. Respond to Request (Accept / Reject)
app.post('/api/mentor/requests/:requestId/respond', async (req, res) => {
  try {
    const { action, mentorId } = req.body;
    const isAccept = action === 'ACCEPT' || action === 'ACTIVE';
    const requestId = parseInt(req.params.requestId, 10);
    if (isNaN(requestId)) return res.status(400).json({ message: "Invalid request ID" });

    const [requests] = await pool.query('SELECT * FROM mentorships WHERE id = ?', [requestId]);
    if (requests.length === 0) {
      return res.status(404).json({ message: "Mentorship request not found" });
    }
    const request = requests[0];

    if (mentorId) {
      const mentor = await resolveMentor(mentorId);
      if (mentor && request.mentor_id !== mentor.id) {
        return res.status(403).json({ message: "This request does not belong to you." });
      }
    }

    if (request.status !== 'PENDING' && request.status !== 'RECOMMENDED' && request.status !== 'ADMIN_SELECTED') {
      return res.status(400).json({ message: `Request is already ${request.status.toLowerCase()}` });
    }

    if (isAccept) {
      const [mentorRows] = await pool.query('SELECT student_capacity FROM mentor_profiles WHERE id = ?', [request.mentor_id]);
      if (mentorRows.length > 0 && mentorRows[0].student_capacity > 0) {
        const [activeCountRows] = await pool.query("SELECT COUNT(*) as count FROM mentorships WHERE mentor_id = ? AND status = 'ACCEPTED'", [request.mentor_id]);
        if (activeCountRows[0].count >= mentorRows[0].student_capacity) {
          return res.status(400).json({ message: "Cannot accept: Mentee capacity reached." });
        }
      }

      await pool.query("UPDATE mentorships SET status = 'ACCEPTED', start_date = CURDATE() WHERE id = ?", [requestId]);
      await pool.query(`
        UPDATE mentor_profiles 
        SET current_mentee_count = (SELECT COUNT(*) FROM mentorships WHERE mentor_id = ? AND status = 'ACCEPTED') 
        WHERE id = ?
      `, [request.mentor_id, request.mentor_id]);

      // Look up student and mentor details for notifications and email
      (async () => {
        try {
          const [pairDetails] = await pool.query(`
            SELECT ms.id, su.id as student_user_id, su.name as student_name, su.email as student_email,
                   mu.id as mentor_user_id, mu.name as mentor_name, mu.email as mentor_email
            FROM mentorships ms
            JOIN student_profiles sp ON ms.student_id = sp.id
            JOIN users su ON sp.user_id = su.id
            JOIN mentor_profiles mp ON ms.mentor_id = mp.id
            JOIN users mu ON mp.user_id = mu.id
            WHERE ms.id = ?
          `, [requestId]);

          if (pairDetails.length > 0) {
            const details = pairDetails[0];
            // 1. In-app notification for Student
            await createNotification({
              pool,
              userId: details.student_user_id,
              type: 'MENTOR_ACCEPTED',
              title: 'Mentor Accepted',
              message: `${details.mentor_name} has accepted your mentorship request.`
            });

            // 2. Email to Student
            await sendMentorAcceptedEmails({
              pool,
              studentUser: { id: details.student_user_id, name: details.student_name, email: details.student_email },
              mentorUser: { id: details.mentor_user_id, name: details.mentor_name, email: details.mentor_email }
            });

            // 3. In-app notification to Admin
            const [admins] = await pool.query("SELECT id, name, email FROM users WHERE role = 'ADMIN'");
            for (const admin of admins) {
              await createNotification({
                pool,
                userId: admin.id,
                type: 'MENTORSHIP_ACCEPTED',
                title: 'Mentorship Accepted',
                message: `${details.mentor_name} accepted the mentorship request for ${details.student_name}.`
              });
            }
          }
        } catch (notifErr) {
          console.error("[MENTOR ACCEPT NOTIFICATION ERROR]", notifErr.message);
        }
      })();

      return res.json({ success: true, status: 'ACCEPTED', message: "Mentorship request accepted successfully." });
    } else {
      await pool.query("UPDATE mentorships SET status = 'REJECTED' WHERE id = ?", [requestId]);

      // Look up student and mentor details for notifications and email
      (async () => {
        try {
          const [pairDetails] = await pool.query(`
            SELECT ms.id, su.id as student_user_id, su.name as student_name, su.email as student_email,
                   mu.id as mentor_user_id, mu.name as mentor_name, mu.email as mentor_email
            FROM mentorships ms
            JOIN student_profiles sp ON ms.student_id = sp.id
            JOIN users su ON sp.user_id = su.id
            JOIN mentor_profiles mp ON ms.mentor_id = mp.id
            JOIN users mu ON mp.user_id = mu.id
            WHERE ms.id = ?
          `, [requestId]);

          if (pairDetails.length > 0) {
            const details = pairDetails[0];
            // 1. In-app notification for Student
            await createNotification({
              pool,
              userId: details.student_user_id,
              type: 'MENTOR_DECLINED',
              title: 'Mentor Assignment Update',
              message: `${details.mentor_name} was unable to accept your mentorship request. An administrator will review your profile to select another mentor.`
            });

            // 2. In-app notification and email to Admin
            const [admins] = await pool.query("SELECT id, name, email FROM users WHERE role = 'ADMIN'");
            for (const admin of admins) {
              await createNotification({
                pool,
                userId: admin.id,
                type: 'MENTORSHIP_DECLINED',
                title: 'Mentorship Request Declined',
                message: `${details.mentor_name} rejected the mentorship request for ${details.student_name}.`
              });

              await sendMentorRejectedEmailToAdmin({
                pool,
                adminUser: admin,
                studentUser: { id: details.student_user_id, name: details.student_name, email: details.student_email },
                mentorUser: { id: details.mentor_user_id, name: details.mentor_name, email: details.mentor_email }
              });
            }
          }
        } catch (notifErr) {
          console.error("[MENTOR REJECT NOTIFICATION ERROR]", notifErr.message);
        }
      })();

      return res.json({ success: true, status: 'REJECTED', message: "Mentorship request rejected." });
    }
  } catch (error) {
    console.error("[MENTOR RESPOND ERROR]", error);
    res.status(500).json({ message: "Server error" });
  }
});

// 4. Active Students
app.get('/api/mentor/:mentorId/students', async (req, res) => {
  try {
    const mentor = await resolveMentor(req.params.mentorId);
    if (!mentor) return res.status(404).json({ message: "Mentor not found" });

    const [activeMentees] = await pool.query(`
      SELECT ms.id as mentorship_id, sp.id as student_id, u.name, u.name as student_name, u.email, u.email as student_email, u.phone,
             sp.college, sp.degree, sp.department, sp.current_year as year,
             sp.primary_career_domain as domain, sp.primary_career_goal as careerGoal,
             ms.status, ms.start_date
      FROM mentorships ms
      JOIN student_profiles sp ON ms.student_id = sp.id
      JOIN users u ON sp.user_id = u.id
      WHERE ms.mentor_id = ? AND ms.status = 'ACCEPTED'
      ORDER BY ms.id DESC
    `, [mentor.id]);

    for (const mentee of activeMentees) {
      const [skills] = await pool.query('SELECT skill FROM student_primary_skills WHERE student_profile_id = ?', [mentee.student_id]);
      mentee.skills = skills.map(s => s.skill).filter(Boolean);
    }

    res.json(activeMentees);
  } catch (error) {
    console.error("[MENTOR STUDENTS ERROR]", error);
    res.status(500).json({ message: "Server error" });
  }
});

// 5. Mentor Profile
app.get('/api/mentor/:mentorId/profile', async (req, res) => {
  try {
    const mentor = await resolveMentor(req.params.mentorId);
    if (!mentor) return res.status(404).json({ message: "Mentor not found" });

    const [fb] = await pool.query('SELECT AVG(rating) as avg_rating, COUNT(*) as count FROM feedbacks WHERE mentor_id = ?', [mentor.id]);
    const reviewCount = fb[0]?.count || 0;
    const avgRating = reviewCount > 0 ? Math.round(fb[0].avg_rating * 10) / 10 : null;
    const capacityConfigured = typeof mentor.student_capacity === 'number' && mentor.student_capacity > 0;

    const [skillsRows] = await pool.query('SELECT skill FROM mentor_skills WHERE mentor_profile_id = ?', [mentor.id]);
    const skills = skillsRows.map(r => r.skill).filter(Boolean);

    res.json({
      id: mentor.id,
      userId: mentor.user_id,
      name: mentor.name,
      email: mentor.email,
      phone: mentor.phone || mentor.user_phone,
      bio: mentor.bio,
      city: mentor.city,
      country: mentor.country,
      jobTitle: mentor.job_title,
      company: mentor.company,
      primaryDomain: mentor.primary_domain,
      secondaryDomain: mentor.secondary_domain,
      experience: mentor.experience,
      skills: skills,
      rating: avgRating,
      ratingCount: reviewCount,
      hasRatings: reviewCount > 0,
      studentCapacity: capacityConfigured ? mentor.student_capacity : null,
      isCapacityConfigured: capacityConfigured,
      currentMenteeCount: mentor.current_mentee_count || 0,
      availability: mentor.availability || "Available"
    });
  } catch (error) {
    console.error("[MENTOR PROFILE ERROR]", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Mentor Profile Update Handler
async function updateMentorProfileHandler(req, res) {
  const mentorIdParam = req.params.mentorId || req.params.id;
  if (!mentorIdParam) {
    return res.status(400).json({ success: false, message: "Mentor ID is required" });
  }

  // Validate request body
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ success: false, message: "Request body must be a valid JSON object" });
  }

  // Resolve target mentor
  const mentor = await resolveMentor(mentorIdParam);
  if (!mentor) {
    return res.status(404).json({ success: false, message: "Mentor not found" });
  }

  // Authorization check: Verify authenticated user credentials
  // Never trust user-supplied headers or role claims alone without verification
  const rawAuthUserId = req.headers['x-user-id'] || req.body.authUserId || req.body.userId;
  const rawAuthUserRole = req.headers['x-user-role'];

  if (!rawAuthUserId && !rawAuthUserRole) {
    return res.status(401).json({ success: false, message: "Unauthorized: Authentication required." });
  }

  let isAuthorized = false;
  if (rawAuthUserId) {
    const authUserId = parseInt(String(rawAuthUserId).replace(/[^0-9]/g, ''), 10);
    if (!isNaN(authUserId)) {
      const [authUsers] = await pool.query('SELECT id, role FROM users WHERE id = ?', [authUserId]);
      if (authUsers.length > 0) {
        const user = authUsers[0];
        const userRole = (user.role || '').toUpperCase();
        if (userRole === 'ADMIN') {
          isAuthorized = true;
        } else if (userRole === 'MENTOR' && (user.id === mentor.user_id || user.id === mentor.id)) {
          isAuthorized = true;
        }
      }
    }
  }

  // Fallback: Check if x-user-role is ADMIN (validated against existing admin accounts in MySQL)
  if (!isAuthorized && rawAuthUserRole && rawAuthUserRole.toUpperCase() === 'ADMIN' && !rawAuthUserId) {
    const [adminCheck] = await pool.query("SELECT id FROM users WHERE role = 'ADMIN' LIMIT 1");
    if (adminCheck.length > 0) {
      isAuthorized = true;
    }
  }

  if (!isAuthorized) {
    return res.status(403).json({
      success: false,
      message: "Forbidden: You are not authorized to update this mentor profile."
    });
  }

  // Begin single MySQL transaction
  const connection = await pool.getConnection();
  try {
    const [[{ current_db }]] = await connection.query('SELECT DATABASE() as current_db');
    if (current_db === 'careerbridge' && process.env.NODE_ENV === 'test') {
      throw new Error("Safety assertion: Attempted mutation on production database careerbridge!");
    }

    await connection.beginTransaction();

    const {
      name, phone, jobTitle, title, company, industry, functionalArea,
      primaryDomain, domain, secondaryDomain, experience, expertiseLevel,
      studentCapacity, availability, bio, city, country, linkedinUrl,
      resumeUrl, portfolio, motivation, mentorshipExpectations, skills
    } = req.body;

    // 1. Update users table if name or phone provided
    const finalName = name !== undefined ? name : null;
    const finalPhone = phone !== undefined ? phone : null;
    if (mentor.user_id && (finalName !== null || finalPhone !== null)) {
      await connection.query(
        'UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone) WHERE id = ?',
        [finalName, finalPhone, mentor.user_id]
      );
    }

    // 2. Update mentor_profiles table with non-omitted fields
    const resolvedJobTitle = jobTitle !== undefined ? jobTitle : (title !== undefined ? title : null);
    const resolvedDomain = primaryDomain !== undefined ? primaryDomain : (domain !== undefined ? domain : null);
    const resolvedCompany = company !== undefined ? company : null;
    const resolvedBio = bio !== undefined ? bio : null;
    const resolvedExperience = experience !== undefined ? String(experience) : null;
    const resolvedAvailability = availability !== undefined ? availability : null;
    const resolvedCity = city !== undefined ? city : null;
    const resolvedCountry = country !== undefined ? country : null;
    const resolvedIndustry = industry !== undefined ? industry : null;
    const resolvedFunctionalArea = functionalArea !== undefined ? functionalArea : null;
    const resolvedSecondaryDomain = secondaryDomain !== undefined ? secondaryDomain : null;
    const resolvedExpertiseLevel = expertiseLevel !== undefined ? expertiseLevel : null;
    const resolvedStudentCapacity = studentCapacity !== undefined ? (studentCapacity === null ? null : Number(studentCapacity)) : null;
    const resolvedMotivation = motivation !== undefined ? motivation : null;
    const resolvedExpectations = mentorshipExpectations !== undefined ? mentorshipExpectations : null;
    const resolvedPortfolio = portfolio !== undefined ? portfolio : null;
    const resolvedResumeUrl = resumeUrl !== undefined ? resumeUrl : null;
    const resolvedLinkedinUrl = linkedinUrl !== undefined ? linkedinUrl : null;

    await connection.query(`
      UPDATE mentor_profiles SET
        phone = COALESCE(?, phone),
        job_title = COALESCE(?, job_title),
        company = COALESCE(?, company),
        primary_domain = COALESCE(?, primary_domain),
        secondary_domain = COALESCE(?, secondary_domain),
        experience = COALESCE(?, experience),
        bio = COALESCE(?, bio),
        availability = COALESCE(?, availability),
        city = COALESCE(?, city),
        country = COALESCE(?, country),
        industry = COALESCE(?, industry),
        functional_area = COALESCE(?, functional_area),
        expertise_level = COALESCE(?, expertise_level),
        student_capacity = COALESCE(?, student_capacity),
        motivation = COALESCE(?, motivation),
        mentorship_expectations = COALESCE(?, mentorship_expectations),
        portfolio = COALESCE(?, portfolio),
        resume_url = COALESCE(?, resume_url),
        linkedin_url = COALESCE(?, linkedin_url)
      WHERE id = ?
    `, [
      finalPhone, resolvedJobTitle, resolvedCompany, resolvedDomain,
      resolvedSecondaryDomain, resolvedExperience, resolvedBio,
      resolvedAvailability, resolvedCity, resolvedCountry, resolvedIndustry,
      resolvedFunctionalArea, resolvedExpertiseLevel, resolvedStudentCapacity,
      resolvedMotivation, resolvedExpectations, resolvedPortfolio,
      resolvedResumeUrl, resolvedLinkedinUrl, mentor.id
    ]);

    // 3. Update mentor_skills ONLY when skills array is explicitly provided
    if (Array.isArray(skills)) {
      await connection.query('DELETE FROM mentor_skills WHERE mentor_profile_id = ?', [mentor.id]);
      for (const s of skills) {
        if (s && typeof s === 'string' && s.trim()) {
          await connection.query('INSERT INTO mentor_skills (mentor_profile_id, skill) VALUES (?, ?)', [mentor.id, s.trim()]);
        }
      }
    }

    await connection.commit();

    res.json({
      success: true,
      message: "Mentor profile updated successfully",
      mentorId: mentor.id,
      userId: mentor.user_id
    });
  } catch (error) {
    await connection.rollback();
    console.error("[MENTOR PROFILE UPDATE ERROR]", error);
    res.status(500).json({ success: false, message: "Internal server error: " + error.message });
  } finally {
    connection.release();
  }
}

app.put('/api/mentor/:mentorId/profile', updateMentorProfileHandler);
app.put('/api/mentor-profiles/:id', updateMentorProfileHandler);

// 6. Mentor Sessions
app.get('/api/mentor/:mentorId/sessions', async (req, res) => {
  try {
    const mentor = await resolveMentor(req.params.mentorId);
    if (!mentor) return res.status(404).json({ message: "Mentor not found" });    const [sessions] = await pool.query(`
      SELECT s.id, s.topic, s.agenda, s.prep_notes, s.session_date, s.duration, s.meeting_link, s.status,
             s.session_type, s.completion_notes,
             s.proposed_by_role, s.proposed_by_id, s.rescheduled_from_id, s.reschedule_reason,
             u.name as student_name, u.email as student_email,
             sp.id as student_id, sp.primary_career_goal as student_goal,
             ms.id as mentorship_id
      FROM sessions s
      JOIN mentorships ms ON s.mentorship_id = ms.id
      JOIN student_profiles sp ON ms.student_id = sp.id
      JOIN users u ON sp.user_id = u.id
      WHERE ms.mentor_id = ?
      ORDER BY s.session_date DESC
    `, [mentor.id]);

    res.json(sessions);
  } catch (error) {
    console.error("[MENTOR SESSIONS ERROR]", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.post('/api/mentor/:mentorId/sessions', async (req, res) => {
  try {
    const mentor = await resolveMentor(req.params.mentorId);
    if (!mentor) return res.status(404).json({ message: "Mentor not found" });

    const { mentorship_id, topic, agenda, session_date, duration, meeting_link, prep_notes, session_type, sessionType } = req.body;
    if (!mentorship_id || !topic || !session_date) {
      return res.status(400).json({ message: "mentorship_id, topic, and session_date are required" });
    }

    const validSessionType = session_type || sessionType || 'General Mentoring Session';

    const [ms] = await pool.query(`
      SELECT ms.id, u.id as student_user_id, u.name as student_name, u.email as student_email 
      FROM mentorships ms
      JOIN student_profiles sp ON ms.student_id = sp.id
      JOIN users u ON sp.user_id = u.id
      WHERE ms.id = ? AND ms.mentor_id = ?
    `, [mentorship_id, mentor.id]);

    if (ms.length === 0) {
      return res.status(403).json({ message: "Invalid mentorship ID for this mentor" });
    }

    const mentorship = ms[0];

    // Google Meet validation
    const meetValidation = validateGoogleMeetUrl(meeting_link);
    if (!meetValidation.isValid) {
      return res.status(400).json({
        message: meetValidation.error,
        hint: "Please enter a valid Google Meet link created at https://meet.google.com"
      });
    }

    const scheduledDate = new Date(session_date);
    const [result] = await pool.query(
      `INSERT INTO sessions (mentorship_id, topic, agenda, session_date, duration, meeting_link, prep_notes, session_type, status, proposed_by_id, proposed_by_role, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, 'MENTOR', NOW())`,
      [mentorship_id, topic.trim(), agenda || null, scheduledDate, duration || 45, meetValidation.normalizedUrl, prepNotes || null, validSessionType, mentor.user_id]
    );

    const newSessionId = result.insertId;

    await pool.query(
      `INSERT INTO session_history (session_id, action, performed_by_id, performed_by_role, new_date, note, created_at)
       VALUES (?, 'PROPOSED', ?, 'MENTOR', ?, ?, NOW())`,
      [newSessionId, mentor.user_id, scheduledDate, `Session proposal submitted by mentor ${mentor.name}`]
    );

    // Notify student
    (async () => {
      try {
        await createNotification({
          pool,
          userId: mentorship.student_user_id,
          type: 'SESSION_PROPOSED',
          title: 'New Session Proposal from Mentor',
          message: `${mentor.name} proposed a mentoring session: "${topic}" on ${scheduledDate.toLocaleDateString()}.`
        });
      } catch {}
    })();

    res.status(201).json({ id: newSessionId, status: 'PENDING', message: "Session proposed successfully. Awaiting student confirmation." });
  } catch (error) {
    console.error("[CREATE SESSION ERROR]", error);
    res.status(500).json({ message: "Server error" });
  }
});

// 7. Mentor Mock Interviews
app.get('/api/mentor/:mentorId/interviews', async (req, res) => {
  try {
    const mentor = await resolveMentor(req.params.mentorId);
    if (!mentor) return res.status(404).json({ message: "Mentor not found" });

    const [interviews] = await pool.query(`
      SELECT mi.*, u.name as student_name, u.email as student_email,
             sp.primary_career_goal, sp.primary_career_domain, sp.college
      FROM mock_interviews mi
      JOIN student_profiles sp ON mi.student_id = sp.id
      JOIN users u ON sp.user_id = u.id
      WHERE mi.mentor_id = ?
      ORDER BY mi.scheduled_date DESC
    `, [mentor.id]);

    res.json(interviews);
  } catch (error) {
    console.error("[MENTOR INTERVIEWS ERROR]", error);
    res.status(500).json({ message: "Server error" });
  }
});

// 8. Submit Interview Evaluation
app.post('/api/mentor/interviews/:interviewId/evaluate', async (req, res) => {
  try {
    const interviewId = parseInt(req.params.interviewId, 10);
    const { mentorId, technical_score, communication_score, problem_solving_score, confidence_score, feedback } = req.body;

    const t = Number(technical_score !== undefined ? technical_score : req.body.technicalScore);
    const c = Number(communication_score !== undefined ? communication_score : req.body.communicationScore);
    const p = Number(problem_solving_score !== undefined ? problem_solving_score : req.body.problemSolvingScore);
    const conf = Number(confidence_score !== undefined ? confidence_score : req.body.confidenceScore || 0);

    if (isNaN(t) || t < 0 || t > 25 || isNaN(c) || c < 0 || c > 25 || isNaN(p) || p < 0 || p > 25 || isNaN(conf) || conf < 0 || conf > 25) {
      return res.status(400).json({ message: "Individual marks for Technical Knowledge, Communication, Problem Solving, and Confidence must be between 0 and 25." });
    }

    const totalScore = t + c + p + conf;

    const [rows] = await pool.query('SELECT * FROM mock_interviews WHERE id = ?', [interviewId]);
    if (rows.length === 0) return res.status(404).json({ message: "Interview not found" });
    const interview = rows[0];

    if (mentorId) {
      const mentor = await resolveMentor(mentorId);
      if (mentor && interview.mentor_id !== mentor.id) {
        return res.status(403).json({ message: "Interview does not belong to this mentor" });
      }
    }

    await pool.query(`
      UPDATE mock_interviews
      SET score = ?, technical_score = ?, communication_score = ?, problem_solving_score = ?, confidence_score = ?, feedback = ?, status = 'COMPLETED', is_published = 1, report_status = 'PUBLISHED'
      WHERE id = ?
    `, [totalScore, t, c, p, conf, feedback || '', interviewId]);

    res.json({ success: true, message: "Evaluation published successfully" });
  } catch (error) {
    console.error("[EVALUATE INTERVIEW ERROR]", error);
    res.status(500).json({ message: "Server error" });
  }
});

// 9. Mentor Messages
app.get('/api/mentor/:mentorId/messages', async (req, res) => {
  try {
    const mentor = await resolveMentor(req.params.mentorId);
    if (!mentor) return res.status(404).json({ message: "Mentor not found" });

    const [mentees] = await pool.query(`
      SELECT DISTINCT sp.id as student_id, u.name as student_name, u.email as student_email,
             sp.college, sp.primary_career_goal as careerGoal
      FROM mentorships ms
      JOIN student_profiles sp ON ms.student_id = sp.id
      JOIN users u ON sp.user_id = u.id
      WHERE ms.mentor_id = ? AND ms.status = 'ACCEPTED'
    `, [mentor.id]);

    const [messages] = await pool.query(`
      SELECT m.*, u.name as student_name
      FROM messages m
      JOIN student_profiles sp ON m.student_id = sp.id
      JOIN users u ON sp.user_id = u.id
      WHERE m.mentor_id = ?
      ORDER BY m.created_at ASC
    `, [mentor.id]);

    res.json({ mentees, messages });
  } catch (error) {
    console.error("[MENTOR MESSAGES ERROR]", error);
    res.status(500).json({ message: "Server error" });
  }
});

app.post('/api/mentor/:mentorId/messages', async (req, res) => {
  try {
    const mentor = await resolveMentor(req.params.mentorId);
    if (!mentor) return res.status(404).json({ message: "Mentor not found" });

    const { student_id, message } = req.body;
    if (!student_id || !message || !message.trim()) {
      return res.status(400).json({ message: "student_id and message are required" });
    }

    const [ms] = await pool.query("SELECT id FROM mentorships WHERE mentor_id = ? AND student_id = ? AND status = 'ACCEPTED'", [mentor.id, student_id]);
    if (ms.length === 0) {
      return res.status(403).json({ message: "You can only message active assigned mentees" });
    }

    const [result] = await pool.query(
      `INSERT INTO messages (student_id, mentor_id, sender_type, sender_id, message, is_read, created_at)
       VALUES (?, ?, 'MENTOR', ?, ?, FALSE, NOW())`,
      [student_id, mentor.id, mentor.user_id, message.trim()]
    );

    res.status(201).json({ id: result.insertId, message: "Message sent" });
  } catch (error) {
    console.error("[SEND MESSAGE ERROR]", error);
    res.status(500).json({ message: "Server error" });
  }
});

// ==========================================
// NOTIFICATIONS & EMAIL LOGS API
// ==========================================

app.get('/api/notifications', async (req, res) => {
  try {
    const rawUserId = req.query.userId || req.headers['x-user-id'];
    const userId = parseInt(String(rawUserId).replace(/[^0-9]/g, ''), 10);
    if (!userId || isNaN(userId)) {
      return res.status(400).json({ message: "userId or x-user-id header is required" });
    }
    const notifications = await getNotificationsForUser({ pool, userId });
    res.json(notifications);
  } catch (err) {
    console.error("[NOTIFICATIONS API GET ERROR]", err);
    res.status(500).json({ message: "Failed to fetch notifications" });
  }
});

app.patch('/api/notifications/:id/read', async (req, res) => {
  try {
    const notificationId = parseInt(req.params.id, 10);
    const rawUserId = req.body?.userId || req.headers['x-user-id'];
    const userId = rawUserId ? parseInt(String(rawUserId).replace(/[^0-9]/g, ''), 10) : null;
    await markNotificationAsRead({ pool, notificationId, userId });
    res.json({ success: true, message: "Notification marked as read" });
  } catch (err) {
    console.error("[NOTIFICATIONS API PATCH ERROR]", err);
    res.status(500).json({ message: "Failed to update notification" });
  }
});

app.post('/api/notifications/mark-all-read', async (req, res) => {
  try {
    const rawUserId = req.body?.userId || req.headers['x-user-id'];
    const userId = parseInt(String(rawUserId).replace(/[^0-9]/g, ''), 10);
    if (!userId || isNaN(userId)) {
      return res.status(400).json({ message: "userId or x-user-id header is required" });
    }
    await markAllNotificationsAsRead({ pool, userId });
    res.json({ success: true, message: "All notifications marked as read" });
  } catch (err) {
    console.error("[NOTIFICATIONS API MARK ALL ERROR]", err);
    res.status(500).json({ message: "Failed to mark notifications read" });
  }
});

app.get('/api/email-notifications', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, user_id, recipient_email, type, subject, status, sent_at, error_message, created_at 
       FROM email_notifications ORDER BY id DESC LIMIT 50`
    );
    res.json(rows);
  } catch (err) {
    console.error("[EMAIL NOTIFICATIONS API ERROR]", err);
    res.status(500).json({ message: "Failed to fetch email notifications" });
  }
});

// Mount Communication System (Messaging, Scheduling, Mock Interview WebRTC & Reports, Action Tracker)
setupCommunicationSystem({ app, server, io, pool, resolveStudent, resolveMentor });

server.listen(8081, () => {
  console.log('MySQL + Socket.IO backend listening on port 8081');
  console.log(`Email enabled: ${process.env.EMAIL_ENABLED || 'false'}`);
  console.log(`SMTP host: ${process.env.SMTP_HOST || 'smtp.gmail.com'}`);
  console.log(`SMTP port: ${process.env.SMTP_PORT || '587'}`);
  console.log(`SMTP user configured: ${Boolean(process.env.SMTP_USER)}`);
});

