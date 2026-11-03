require('dotenv').config();
const nodemailer = require('nodemailer');

/**
 * Creates and returns a configured Nodemailer transporter.
 */
function createTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass
    },
    tls: {
      rejectUnauthorized: false
    },
    // Safe timeouts to avoid hung requests
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });
}

/**
 * Sends an email using SMTP if EMAIL_ENABLED=true and credentials are configured.
 * Never throws an uncaught error and never leaks passwords.
 */
async function sendEmail({ to, subject, html, text }) {
  const emailEnabled = String(process.env.EMAIL_ENABLED).toLowerCase() === 'true';

  if (!emailEnabled) {
    console.log(`[EMAIL SERVICE] (Simulation) EMAIL_ENABLED is false. Email skipped for: ${to} | Subject: "${subject}"`);
    return {
      success: false,
      skipped: true,
      message: 'Email sending disabled (EMAIL_ENABLED=false)'
    };
  }

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) {
    console.warn(`[EMAIL SERVICE] SMTP_USER or SMTP_PASS not set in environment. Email cannot be sent to: ${to}`);
    return {
      success: false,
      skipped: false,
      error: 'SMTP credentials missing or Gmail App Password not entered in .env'
    };
  }

  try {
    const transporter = createTransporter();
    if (!transporter) {
      return { success: false, skipped: false, error: 'Could not create transporter' };
    }

    const from = process.env.SMTP_FROM || `"CareerBridge Support" <${user}>`;

    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html: html || `<p>${(text || '').replace(/\n/g, '<br/>')}</p>`
    });

    console.log(`[EMAIL SERVICE] Email sent successfully to ${to} | Message ID: ${info.messageId}`);
    return {
      success: true,
      messageId: info.messageId
    };
  } catch (err) {
    let safeError = err.message;
    if (err.code === 'EAUTH' || err.responseCode === 535 || (err.message && err.message.toLowerCase().includes('auth'))) {
      safeError = 'SMTP authentication failed. Check Gmail App Password and SMTP configuration.';
    }
    console.error(`[EMAIL SERVICE ERROR] Failed to send email to ${to}: ${safeError}`);
    return {
      success: false,
      error: safeError
    };
  }
}

/**
 * Sends an email and records the delivery result in `email_notifications` table.
 * Guaranteed never to throw an error that interrupts business logic.
 */
async function sendAndLogEmail({ pool, userId, recipientEmail, to, type, subject, html, text }) {
  const targetEmail = recipientEmail || to;
  let logId = null;
  try {
    const [result] = await pool.query(
      `INSERT INTO email_notifications (user_id, recipient_email, type, subject, status, created_at)
       VALUES (?, ?, ?, ?, 'PENDING', NOW())`,
      [userId || null, targetEmail, type, subject]
    );
    logId = result.insertId;
  } catch (dbErr) {
    console.error("[EMAIL LOG DB ERROR] Could not insert initial email log:", dbErr.message);
  }

  const emailRes = await sendEmail({ to: targetEmail, subject, html, text });

  if (logId) {
    try {
      if (emailRes.success) {
        await pool.query(
          `UPDATE email_notifications SET status = 'SENT', sent_at = NOW(), error_message = NULL WHERE id = ?`,
          [logId]
        );
      } else if (emailRes.skipped) {
        await pool.query(
          `UPDATE email_notifications SET status = 'SKIPPED', error_message = ? WHERE id = ?`,
          [emailRes.message || 'EMAIL_ENABLED=false', logId]
        );
      } else {
        await pool.query(
          `UPDATE email_notifications SET status = 'FAILED', error_message = ? WHERE id = ?`,
          [emailRes.error || 'Unknown send failure', logId]
        );
      }
    } catch (updateErr) {
      console.error("[EMAIL LOG DB ERROR] Could not update email log status:", updateErr.message);
    }
  }

  return emailRes;
}

/**
 * Event: Student Registration Welcome Email
 */
async function sendStudentWelcomeEmail(pool, user) {
  const subject = "Welcome to CareerBridge";
  const text = `Hello ${user.name || 'Vishnu'},

Welcome to CareerBridge.

Your student account has been successfully created.

You can now log in to CareerBridge using your registered email address and CareerBridge password.

Regards,
CareerBridge Support`;

  const html = `
<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
  <div style="background-color: #1e275d; padding: 20px; color: #ffffff; text-align: center;">
    <h1 style="margin: 0; font-size: 22px;">CareerBridge</h1>
  </div>
  <div style="padding: 24px;">
    <p>Hello <strong>${user.name || 'Vishnu'}</strong>,</p>
    <p>Welcome to CareerBridge.</p>
    <p>Your student account has been successfully created.</p>
    <p>You can now log in to CareerBridge using your registered email address (<code>${user.email}</code>) and CareerBridge password.</p>
    <div style="margin: 25px 0;">
      <a href="http://localhost:8080/login" style="background-color: #2563eb; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 5px; font-weight: bold; display: inline-block;">Go to Student Login</a>
    </div>
    <p>Regards,<br><strong>CareerBridge Support</strong></p>
  </div>
</div>`;

  return sendAndLogEmail({
    pool,
    userId: user.id,
    recipientEmail: user.email,
    type: 'STUDENT_WELCOME',
    subject,
    html,
    text
  });
}

/**
 * Event: Admin Notification Email for New Student Registration
 */
async function sendAdminNewStudentEmail(pool, adminUser, studentUser, registrationTime) {
  const subject = "New Student Registered - CareerBridge";
  const timeFormatted = registrationTime || new Date().toLocaleString();
  const domain = studentUser.domain || studentUser.primaryCareerDomain || 'Artificial Intelligence / Machine Learning';
  const careerGoal = studentUser.careerGoal || studentUser.primaryCareerGoal || 'AI Engineer';
  const skillsStr = Array.isArray(studentUser.skills)
    ? studentUser.skills.join(', ')
    : (studentUser.skills || 'Python, Machine Learning, SQL, TensorFlow');

  const text = `Hello Admin,

A new student has registered on CareerBridge.

Student:
${studentUser.name || 'Vishnu'}

Email:
${studentUser.email}

Domain:
${domain}

Career Goal:
${careerGoal}

Skills:
${skillsStr}

Registration Time:
${timeFormatted}

Please open the CareerBridge Admin Dashboard to view the student's profile.

Regards,
CareerBridge Support`;

  const html = `
<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
  <div style="background-color: #1e275d; padding: 20px; color: #ffffff; text-align: center;">
    <h1 style="margin: 0; font-size: 22px;">CareerBridge Admin Console</h1>
  </div>
  <div style="padding: 24px;">
    <p>Hello Admin,</p>
    <p>A new student has registered on CareerBridge.</p>
    <div style="background-color: #f8fafc; border-left: 4px solid #3b82f6; padding: 14px 18px; margin: 18px 0;">
      <p style="margin: 0 0 6px 0;"><strong>Student:</strong> ${studentUser.name || 'Vishnu'}</p>
      <p style="margin: 0 0 6px 0;"><strong>Email:</strong> <code>${studentUser.email}</code></p>
      <p style="margin: 0 0 6px 0;"><strong>Domain:</strong> ${domain}</p>
      <p style="margin: 0 0 6px 0;"><strong>Career Goal:</strong> ${careerGoal}</p>
      <p style="margin: 0 0 6px 0;"><strong>Skills:</strong> ${skillsStr}</p>
      <p style="margin: 0; font-size: 13px; color: #64748b;"><strong>Registration Time:</strong> ${timeFormatted}</p>
    </div>
    <p>Please open the CareerBridge Admin Dashboard to view the student's profile and assign an eligible mentor.</p>
    <div style="margin: 25px 0;">
      <a href="http://localhost:8080/admin/matching" style="background-color: #1e275d; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 5px; font-weight: bold; display: inline-block;">Open Admin Dashboard</a>
    </div>
    <p>Regards,<br><strong>CareerBridge Support</strong></p>
  </div>
</div>`;

  return sendAndLogEmail({
    pool,
    userId: adminUser.id,
    recipientEmail: adminUser.email,
    type: 'STUDENT_REGISTERED',
    subject,
    html,
    text
  });
}

/**
 * Event: Admin Notification Email for New Mentor Registration
 */
async function sendAdminNewMentorEmail(pool, adminUser, mentorUser, registrationTime) {
  const subject = "New Mentor Registered - CareerBridge";
  const timeFormatted = registrationTime || new Date().toLocaleString();
  const text = `Hello Admin,

A new mentor has registered on CareerBridge.

Mentor Name:
${mentorUser.name || 'New Mentor'}

Email:
${mentorUser.email}

Registration Time:
${timeFormatted}

Please open the CareerBridge Admin Dashboard to review the mentor's profile.

Regards,
CareerBridge Team`;

  const html = `
<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
  <div style="background-color: #1e275d; padding: 20px; color: #ffffff; text-align: center;">
    <h1 style="margin: 0; font-size: 22px;">CareerBridge Admin Console</h1>
  </div>
  <div style="padding: 24px;">
    <p>Hello Admin,</p>
    <p>A new mentor has registered on CareerBridge.</p>
    <div style="background-color: #f8fafc; border-left: 4px solid #10b981; padding: 14px 18px; margin: 18px 0;">
      <p style="margin: 0 0 6px 0;"><strong>Mentor Name:</strong> ${mentorUser.name}</p>
      <p style="margin: 0 0 6px 0;"><strong>Email:</strong> <code>${mentorUser.email}</code></p>
      <p style="margin: 0; font-size: 13px; color: #64748b;"><strong>Registration Time:</strong> ${timeFormatted}</p>
    </div>
    <p>Please open the CareerBridge Admin Dashboard to review the mentor's profile.</p>
    <div style="margin: 25px 0;">
      <a href="http://localhost:3000/admin/mentors" style="background-color: #1e275d; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 5px; font-weight: bold; display: inline-block;">View Mentor Profiles</a>
    </div>
    <p>Regards,<br><strong>CareerBridge Team</strong></p>
  </div>
</div>`;

  return sendAndLogEmail({
    pool,
    userId: adminUser.id,
    recipientEmail: adminUser.email,
    type: 'MENTOR_REGISTERED',
    subject,
    html,
    text
  });
}

/**
 * Event: Mentor Registration Welcome Email
 */
async function sendMentorWelcomeEmail(pool, user) {
  const subject = "Welcome to CareerBridge";
  const text = `Hello ${user.name || 'Mentor'},

Welcome to CareerBridge.

Your mentor account has been created successfully.

You can now log in using your registered email address and CareerBridge password.

Regards,
CareerBridge Team`;

  const html = `
<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
  <div style="background-color: #1e275d; padding: 20px; color: #ffffff; text-align: center;">
    <h1 style="margin: 0; font-size: 22px;">CareerBridge</h1>
  </div>
  <div style="padding: 24px;">
    <p>Hello <strong>${user.name || 'Mentor'}</strong>,</p>
    <p>Welcome to CareerBridge.</p>
    <p>Your mentor account has been created successfully.</p>
    <p>You can now log in using your registered email address (<code>${user.email}</code>) and your CareerBridge password.</p>
    <div style="margin: 25px 0;">
      <a href="http://localhost:3000/login" style="background-color: #2563eb; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 5px; font-weight: bold; display: inline-block;">Go to Login</a>
    </div>
    <p>Regards,<br><strong>CareerBridge Team</strong></p>
  </div>
</div>`;

  return sendAndLogEmail({
    pool,
    userId: user.id,
    recipientEmail: user.email,
    type: 'MENTOR_WELCOME',
    subject,
    html,
    text
  });
}

/**
 * Event: Admin Assigns Mentor
 * Sends email to Student and to Mentor
 */
async function sendMentorAssignmentEmails({ pool, studentUser, mentorUser }) {
  // 1. Student Email
  const studentSubject = "Your CareerBridge Mentor Assignment";
  const studentText = `Hello ${studentUser.name || 'Student'},

A mentor has been selected for your CareerBridge mentorship.

Mentor:
${mentorUser.name || 'Your Assigned Mentor'}

The mentor must accept the mentorship request before the mentorship becomes active.

Regards,
CareerBridge Team`;

  const studentHtml = `
<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
  <div style="background-color: #1e275d; padding: 20px; color: #ffffff; text-align: center;">
    <h1 style="margin: 0; font-size: 22px;">CareerBridge</h1>
  </div>
  <div style="padding: 24px;">
    <p>Hello <strong>${studentUser.name || 'Student'}</strong>,</p>
    <p>A mentor has been selected for your CareerBridge mentorship.</p>
    <div style="background-color: #f8fafc; border-left: 4px solid #3b82f6; padding: 12px 16px; margin: 16px 0;">
      <p style="margin: 0; font-weight: bold; color: #1e293b;">Mentor: ${mentorUser.name}</p>
      <p style="margin: 4px 0 0 0; font-size: 13px; color: #64748b;">Status: Pending Mentor Acceptance</p>
    </div>
    <p>The mentor must accept the mentorship request before the mentorship becomes active.</p>
    <p>Regards,<br><strong>CareerBridge Team</strong></p>
  </div>
</div>`;

  const p1 = sendAndLogEmail({
    pool,
    userId: studentUser.id,
    recipientEmail: studentUser.email,
    type: 'MENTOR_ASSIGNED_STUDENT',
    subject: studentSubject,
    html: studentHtml,
    text: studentText
  });

  // 2. Mentor Request Email
  const domain = studentUser.domain || studentUser.primaryCareerDomain || 'Artificial Intelligence / Machine Learning';
  const careerGoal = studentUser.careerGoal || studentUser.primaryCareerGoal || 'AI Engineer';
  const skillsStr = Array.isArray(studentUser.skills)
    ? studentUser.skills.join(', ')
    : (studentUser.skills || 'Python, Machine Learning, SQL, TensorFlow');

  const mentorSubject = "New CareerBridge Mentorship Request";
  const mentorText = `Hello ${mentorUser.name || 'Mentor'},

You have received a new mentorship request from ${studentUser.name || 'Rajasekar'}.

Student:
${studentUser.name || 'Rajasekar'}

Career Goal:
${careerGoal}

Domain:
${domain}

Skills:
${skillsStr}

Please log in to your Mentor Dashboard to Accept or Reject this request.

Regards,
CareerBridge Support`;

  const mentorHtml = `
<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
  <div style="background-color: #1e275d; padding: 20px; color: #ffffff; text-align: center;">
    <h1 style="margin: 0; font-size: 22px;">CareerBridge</h1>
  </div>
  <div style="padding: 24px;">
    <p>Hello <strong>${mentorUser.name || 'Mentor'}</strong>,</p>
    <p>You have received a new mentorship request from <strong>${studentUser.name || 'Rajasekar'}</strong>.</p>
    <div style="background-color: #f8fafc; border-left: 4px solid #10b981; padding: 14px 18px; margin: 16px 0;">
      <p style="margin: 0 0 6px 0;"><strong>Student:</strong> ${studentUser.name || 'Rajasekar'}</p>
      <p style="margin: 0 0 6px 0;"><strong>Career Goal:</strong> ${careerGoal}</p>
      <p style="margin: 0 0 6px 0;"><strong>Domain:</strong> ${domain}</p>
      <p style="margin: 0 0 6px 0;"><strong>Skills:</strong> ${skillsStr}</p>
    </div>
    <p>Please log in to your Mentor Dashboard to Accept or Reject this request.</p>
    <div style="margin: 25px 0;">
      <a href="http://localhost:8080/mentor" style="background-color: #10b981; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 5px; font-weight: bold; display: inline-block;">Open Mentor Dashboard</a>
    </div>
    <p>Regards,<br><strong>CareerBridge Support</strong></p>
  </div>
</div>`;

  const p2 = sendAndLogEmail({
    pool,
    userId: mentorUser.id,
    recipientEmail: mentorUser.email,
    type: 'MENTOR_REQUEST_RECEIVED',
    subject: mentorSubject,
    html: mentorHtml,
    text: mentorText
  });

  return Promise.all([p1, p2]);
}

/**
 * Event: Mentor Accepts Mentorship
 * Sends email to Student
 */
async function sendMentorAcceptedEmails({ pool, studentUser, mentorUser }) {
  const subject = "Your CareerBridge Mentor Has Accepted";
  const text = `Hello ${studentUser.name || 'Vishnu'},

Your mentor has accepted your CareerBridge mentorship request.

Mentor:
${mentorUser.name || 'Your Mentor'}

You can now open My Mentor in your Student Dashboard.

Regards,
CareerBridge Support`;

  const html = `
<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
  <div style="background-color: #1e275d; padding: 20px; color: #ffffff; text-align: center;">
    <h1 style="margin: 0; font-size: 22px;">CareerBridge</h1>
  </div>
  <div style="padding: 24px;">
    <p>Hello <strong>${studentUser.name || 'Vishnu'}</strong>,</p>
    <p>Your mentor has accepted your CareerBridge mentorship request.</p>
    <div style="background-color: #f0fdf4; border-left: 4px solid #16a34a; padding: 12px 16px; margin: 16px 0;">
      <p style="margin: 0; font-weight: bold; color: #166534;">Mentor: ${mentorUser.name}</p>
      <p style="margin: 4px 0 0 0; font-size: 13px; color: #15803d;">Status: Active Mentorship</p>
    </div>
    <p>You can now open My Mentor in your Student Dashboard.</p>
    <div style="margin: 25px 0;">
      <a href="http://localhost:8080/student/my-mentor" style="background-color: #16a34a; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 5px; font-weight: bold; display: inline-block;">Open My Mentor</a>
    </div>
    <p>Regards,<br><strong>CareerBridge Support</strong></p>
  </div>
</div>`;

  return sendAndLogEmail({
    pool,
    userId: studentUser.id,
    recipientEmail: studentUser.email,
    type: 'MENTOR_ACCEPTED_STUDENT',
    subject,
    html,
    text
  });
}

/**
 * Event: Mentor Rejects Mentorship
 * Sends notification email to Admin (if admin email exists)
 */
async function sendMentorRejectedEmailToAdmin({ pool, adminUser, studentUser, mentorUser }) {
  if (!adminUser || !adminUser.email) return null;

  const subject = "CareerBridge Mentorship Request Declined";
  const text = `Hello Admin,

Mentor ${mentorUser.name || 'Mentor'} has declined the mentorship request for student ${studentUser.name || 'Student'}.

Please log in to the Admin Console to review the student and select an alternative mentor.

Regards,
CareerBridge Team`;

  const html = `
<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
  <div style="background-color: #1e275d; padding: 20px; color: #ffffff; text-align: center;">
    <h1 style="margin: 0; font-size: 22px;">CareerBridge</h1>
  </div>
  <div style="padding: 24px;">
    <p>Hello Admin,</p>
    <p>Mentor <strong>${mentorUser.name}</strong> has declined the mentorship request for student <strong>${studentUser.name}</strong>.</p>
    <p>Please log in to the Admin Console to review and assign an alternative mentor.</p>
    <div style="margin: 25px 0;">
      <a href="http://localhost:3000/admin/matching" style="background-color: #dc2626; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 5px; font-weight: bold; display: inline-block;">Open Admin Matching</a>
    </div>
    <p>Regards,<br><strong>CareerBridge Team</strong></p>
  </div>
</div>`;

  return sendAndLogEmail({
    pool,
    userId: adminUser.id,
    recipientEmail: adminUser.email,
    type: 'MENTOR_DECLINED_ADMIN',
    subject,
    html,
    text
  });
}

/**
 * Event: Password Reset Request
 * Sends password reset link with 15-minute expiration notice.
 */
async function sendPasswordResetEmail({ pool, user, resetToken }) {
  const subject = "CareerBridge Password Reset";
  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const resetUrl = `${frontendUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;
  const userName = user.name || 'CareerBridge User';

  const text = `Hello ${userName},

A password reset was requested for your CareerBridge account.

To choose a new password, click the link below (or copy and paste it into your browser):
${resetUrl}

Please note: This link will expire in 15 minutes.

If you did not request a password reset, you can safely ignore this email. Your current password remains secure and unchanged.

Regards,
CareerBridge Support Team`;

  const html = `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
  <div style="background: linear-gradient(135deg, #1e275d 0%, #2b7cb7 100%); padding: 28px 24px; text-align: center;">
    <h1 style="margin: 0; font-size: 24px; font-weight: 700; color: #ffffff; letter-spacing: -0.5px;">CareerBridge</h1>
    <p style="margin: 6px 0 0; font-size: 14px; color: #e0e7ff;">Password Reset Request</p>
  </div>
  <div style="padding: 32px 28px;">
    <p style="font-size: 16px; margin-top: 0;">Hello <strong>${userName}</strong>,</p>
    <p style="font-size: 15px; color: #475569;">
      We received a request to reset the password for your CareerBridge account associated with <strong>${user.email}</strong>.
    </p>
    <div style="margin: 28px 0; text-align: center;">
      <a href="${resetUrl}" style="background-color: #1e275d; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-weight: 600; font-size: 15px; display: inline-block; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
        Reset My Password
      </a>
    </div>
    <div style="background-color: #f8fafc; border-left: 4px solid #3b82f6; padding: 12px 16px; border-radius: 4px; margin: 24px 0;">
      <p style="margin: 0; font-size: 13px; color: #334155;">
        <strong>Notice:</strong> This reset link will automatically expire in <strong>15 minutes</strong>. It is single-use and can only be used once.
      </p>
    </div>
    <p style="font-size: 13px; color: #64748b;">
      If the button above does not work, copy and paste this link into your browser:
      <br />
      <a href="${resetUrl}" style="color: #2563eb; word-break: break-all; font-size: 12px;">${resetUrl}</a>
    </p>
    <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 24px 0;" />
    <p style="font-size: 13px; color: #94a3b8; margin-bottom: 0;">
      If you did not make this request, you can safely ignore this email. No changes will be made to your account.
    </p>
  </div>
  <div style="background-color: #f8fafc; padding: 16px 24px; text-align: center; border-top: 1px solid #e2e8f0;">
    <p style="margin: 0; font-size: 12px; color: #94a3b8;">
      &copy; CareerBridge Platform. All rights reserved.
    </p>
  </div>
</div>`;

  return sendAndLogEmail({
    pool,
    userId: user.id,
    recipientEmail: user.email,
    type: 'PASSWORD_RESET',
    subject,
    html,
    text
  });
}

module.exports = {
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
};
