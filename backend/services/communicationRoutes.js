const { validateGoogleMeetUrl } = require('./meetingValidator');
const {
  sendSessionProposalEmail,
  sendSessionStatusEmail,
  sendMockInterviewInviteEmail,
  sendMockInterviewStatusEmail,
  sendEvaluationPublishedEmail,
  sendMessageNotificationEmail
} = require('./communicationEmailTemplates');
const { generateEvidenceBasedReport } = require('./interviewReportService');
const { createNotification } = require('./notificationService');

function setupCommunicationSystem({ app, server, io, pool, resolveStudent, resolveMentor }) {
  console.log('[COMMUNICATION SYSTEM] Initializing real-time Socket.IO and communication API endpoints...');

  // ==========================================
  // Socket.IO Real-time Events
  // ==========================================
  io.on('connection', socket => {
    // Join personal user room
    socket.on('register_user', ({ userId }) => {
      if (userId) {
        const roomName = `user_${userId}`;
        socket.join(roomName);
        console.log(`[SOCKET] User ${userId} joined room ${roomName}`);
      }
    });

    // Join conversation room
    socket.on('join_conversation', ({ conversationId }) => {
      if (conversationId) {
        socket.join(conversationId);
        console.log(`[SOCKET] Socket ${socket.id} joined conversation ${conversationId}`);
      }
    });

    // Leave conversation room
    socket.on('leave_conversation', ({ conversationId }) => {
      if (conversationId) {
        socket.leave(conversationId);
      }
    });

    // WebRTC Mock Interview Room
    socket.on('join_interview_room', ({ interviewId, userId, role, name }) => {
      const room = `interview_${interviewId}`;
      socket.join(room);
      console.log(`[WEBRTC] User ${name} (${role}) joined ${room}`);
      socket.to(room).emit('peer_joined', { userId, role, name });
    });

    socket.on('leave_interview_room', ({ interviewId, userId, role }) => {
      const room = `interview_${interviewId}`;
      socket.leave(room);
      socket.to(room).emit('peer_left', { userId, role });
    });

    socket.on('webrtc_offer', ({ interviewId, offer }) => {
      socket.to(`interview_${interviewId}`).emit('webrtc_offer', { offer });
    });

    socket.on('webrtc_answer', ({ interviewId, answer }) => {
      socket.to(`interview_${interviewId}`).emit('webrtc_answer', { answer });
    });

    socket.on('webrtc_ice_candidate', ({ interviewId, candidate }) => {
      socket.to(`interview_${interviewId}`).emit('webrtc_ice_candidate', { candidate });
    });

    // Live Subtitles / Speech Broadcast
    socket.on('live_transcript_utterance', ({ interviewId, utterance }) => {
      socket.to(`interview_${interviewId}`).emit('live_transcript_utterance', utterance);
    });
  });

  // ==========================================
  // FEATURE A: Real Student-Mentor Messaging API
  // ==========================================

  // Unified send message endpoint
  app.post('/api/messages/send', async (req, res) => {
    try {
      const { student_id, mentor_id, sender_type, sender_id, message, reply_to_id } = req.body;

      if (!message || !message.trim()) {
        return res.status(400).json({ message: 'Message content cannot be empty.' });
      }

      if (message.trim().length > 2000) {
        return res.status(400).json({ message: 'Message length exceeds maximum 2000 characters.' });
      }

      // Verify active mentorship
      const [msRows] = await pool.query(
        `SELECT ms.*, u_s.name as student_name, u_s.email as student_email, u_s.id as student_user_id,
                u_m.name as mentor_name, u_m.email as mentor_email, u_m.id as mentor_user_id
         FROM mentorships ms
         JOIN student_profiles sp ON ms.student_id = sp.id
         JOIN users u_s ON sp.user_id = u_s.id
         JOIN mentor_profiles mp ON ms.mentor_id = mp.id
         JOIN users u_m ON mp.user_id = u_m.id
         WHERE ms.student_id = ? AND ms.mentor_id = ? AND ms.status IN ('ACCEPTED', 'ACTIVE')
         LIMIT 1`,
        [student_id, mentor_id]
      );

      if (msRows.length === 0) {
        return res.status(403).json({
          message: 'Forbidden: You can only communicate with your actively assigned mentorship partner.'
        });
      }

      const mentorship = msRows[0];
      const isStudent = (sender_type || '').toUpperCase() === 'STUDENT';
      const recipientUserId = isStudent ? mentorship.mentor_user_id : mentorship.student_user_id;
      const recipientName = isStudent ? mentorship.mentor_name : mentorship.student_name;
      const recipientEmail = isStudent ? mentorship.mentor_email : mentorship.student_email;
      const senderName = isStudent ? mentorship.student_name : mentorship.mentor_name;

      // Save to MySQL
      const [result] = await pool.query(
        `INSERT INTO messages (student_id, mentor_id, sender_type, sender_id, message, reply_to_id, is_read, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, NOW())`,
        [student_id, mentor_id, isStudent ? 'STUDENT' : 'MENTOR', sender_id || (isStudent ? mentorship.student_user_id : mentorship.mentor_user_id), message.trim(), reply_to_id || null]
      );

      const newMessageId = result.insertId;

      // Fetch created record with formatted date
      const [rows] = await pool.query(
        `SELECT m.*, DATE_FORMAT(m.created_at, '%Y-%m-%d %H:%i') as formatted_date,
                rm.message as reply_preview
         FROM messages m
         LEFT JOIN messages rm ON m.reply_to_id = rm.id
         WHERE m.id = ?`,
        [newMessageId]
      );

      const savedMsg = rows[0];

      // Broadcast real-time Socket.IO events
      const convoRoom = `conversation_${student_id}_${mentor_id}`;
      io.to(convoRoom).emit('new_message', {
        id: String(savedMsg.id),
        from: isStudent ? 'student' : 'mentor',
        text: savedMsg.message,
        at: savedMsg.formatted_date,
        replyTo: savedMsg.reply_preview ? { id: String(savedMsg.reply_to_id), text: savedMsg.reply_preview } : null,
        isRead: false
      });

      io.to(`user_${recipientUserId}`).emit('message_notification', {
        id: savedMsg.id,
        senderName,
        message: savedMsg.message,
        conversationId: convoRoom
      });

      // Asynchronously trigger in-app notification and email
      (async () => {
        try {
          await createNotification({
            pool,
            userId: recipientUserId,
            type: 'NEW_MESSAGE',
            title: `New message from ${senderName}`,
            message: savedMsg.message.length > 100 ? `${savedMsg.message.slice(0, 100)}...` : savedMsg.message
          });

          await sendMessageNotificationEmail({
            pool,
            recipient: { id: recipientUserId, name: recipientName, email: recipientEmail, role: isStudent ? 'MENTOR' : 'STUDENT' },
            sender: { name: senderName },
            previewText: savedMsg.message
          });
        } catch (err) {
          console.error('[MESSAGE NOTIFY ERROR]', err.message);
        }
      })();

      res.status(201).json({
        success: true,
        id: String(savedMsg.id),
        message_id: savedMsg.id,
        from: isStudent ? 'me' : 'them',
        text: savedMsg.message,
        at: savedMsg.formatted_date,
        replyTo: savedMsg.reply_preview ? { id: String(savedMsg.reply_to_id), text: savedMsg.reply_preview } : null,
        isRead: false
      });
    } catch (err) {
      console.error('[MESSAGES SEND ERROR]', err);
      res.status(500).json({ message: 'Internal server error: ' + err.message });
    }
  });

  // Mark messages as read
  app.post('/api/messages/mark-read', async (req, res) => {
    try {
      const { student_id, mentor_id, reader_role } = req.body;
      const targetSenderType = (reader_role || '').toUpperCase() === 'STUDENT' ? 'MENTOR' : 'STUDENT';

      await pool.query(
        `UPDATE messages SET is_read = 1 
         WHERE student_id = ? AND mentor_id = ? AND sender_type = ? AND is_read = 0`,
        [student_id, mentor_id, targetSenderType]
      );

      const convoRoom = `conversation_${student_id}_${mentor_id}`;
      io.to(convoRoom).emit('messages_marked_read', { student_id, mentor_id, readBy: reader_role });

      res.json({ success: true, message: 'Messages marked as read' });
    } catch (err) {
      console.error('[MESSAGES MARK READ ERROR]', err);
      res.status(500).json({ message: 'Error marking messages as read' });
    }
  });

  // ==========================================
  // FEATURE B: Session Scheduling by Either Participant
  // ==========================================

  // Schedule / Propose session
  app.post('/api/sessions/schedule', async (req, res) => {
    try {
      const {
        mentorship_id,
        topic,
        agenda,
        session_date,
        duration,
        meeting_link,
        prep_notes,
        session_type,
        proposed_by_role,
        proposed_by_id
      } = req.body;

      if (!topic || !topic.trim()) {
        return res.status(400).json({ message: 'Session topic is required.' });
      }

      const validSessionType = session_type && session_type.trim() ? session_type.trim() : 'General Mentoring Session';

      if (!session_date) {
        return res.status(400).json({ message: 'Session date and time are required.' });
      }

      const scheduledDate = new Date(session_date);
      if (isNaN(scheduledDate.getTime())) {
        return res.status(400).json({ message: 'Invalid session date and time.' });
      }

      if (scheduledDate < new Date(Date.now() - 5 * 60 * 1000)) {
        return res.status(400).json({ message: 'Session date and time cannot be in the past.' });
      }

      // Google Meet URL validation
      const meetValidation = validateGoogleMeetUrl(meeting_link);
      if (!meetValidation.isValid) {
        return res.status(400).json({
          message: meetValidation.error,
          hint: 'Please create a real Google Meet meeting at https://meet.google.com and paste its link.'
        });
      }

      // Verify mentorship exists and is active
      const [msRows] = await pool.query(
        `SELECT ms.*, 
                sp.id as sp_id, u_s.id as student_user_id, u_s.name as student_name, u_s.email as student_email,
                mp.id as mp_id, u_m.id as mentor_user_id, u_m.name as mentor_name, u_m.email as mentor_email
         FROM mentorships ms
         JOIN student_profiles sp ON ms.student_id = sp.id
         JOIN users u_s ON sp.user_id = u_s.id
         JOIN mentor_profiles mp ON ms.mentor_id = mp.id
         JOIN users u_m ON mp.user_id = u_m.id
         WHERE ms.id = ? AND ms.status IN ('ACCEPTED', 'ACTIVE')`,
        [mentorship_id]
      );

      if (msRows.length === 0) {
        return res.status(400).json({ message: 'Active mentorship not found for scheduling.' });
      }

      const ms = msRows[0];
      const isProposedByStudent = (proposed_by_role || '').toUpperCase() === 'STUDENT';
      const proposerUser = isProposedByStudent
        ? { id: ms.student_user_id, name: ms.student_name, email: ms.student_email, role: 'STUDENT' }
        : { id: ms.mentor_user_id, name: ms.mentor_name, email: ms.mentor_email, role: 'MENTOR' };
      const recipientUser = isProposedByStudent
        ? { id: ms.mentor_user_id, name: ms.mentor_name, email: ms.mentor_email, role: 'MENTOR' }
        : { id: ms.student_user_id, name: ms.student_name, email: ms.student_email, role: 'STUDENT' };

      // Insert session with status 'PENDING'
      const [result] = await pool.query(
        `INSERT INTO sessions (mentorship_id, topic, agenda, session_date, duration, meeting_link, prep_notes, session_type, status, proposed_by_id, proposed_by_role, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, NOW())`,
        [
          mentorship_id,
          topic.trim(),
          agenda ? agenda.trim() : null,
          scheduledDate,
          parseInt(duration, 10) || 45,
          meetValidation.normalizedUrl,
          prep_notes ? prep_notes.trim() : null,
          validSessionType,
          proposed_by_id || proposerUser.id,
          isProposedByStudent ? 'STUDENT' : 'MENTOR'
        ]
      );

      const sessionId = result.insertId;

      // Add audit history
      await pool.query(
        `INSERT INTO session_history (session_id, action, performed_by_id, performed_by_role, new_date, note, created_at)
         VALUES (?, 'PROPOSED', ?, ?, ?, ?, NOW())`,
        [sessionId, proposerUser.id, proposerUser.role, scheduledDate, `Proposed by ${proposerUser.name}`]
      );

      // In-app notification & Email
      (async () => {
        try {
          await createNotification({
            pool,
            userId: recipientUser.id,
            type: 'SESSION_PROPOSED',
            title: 'New Mentoring Session Proposed',
            message: `${proposerUser.name} proposed a session: "${topic.trim()}" on ${scheduledDate.toLocaleDateString()} at ${scheduledDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
          });

          await sendSessionProposalEmail({
            pool,
            recipient: recipientUser,
            proposer: proposerUser,
            session: {
              topic: topic.trim(),
              agenda: agenda || 'General mentorship guidance',
              session_date: scheduledDate,
              duration: parseInt(duration, 10) || 45,
              meeting_link: meetValidation.normalizedUrl,
              prep_notes
            },
            mentorshipId: ms.id
          });
        } catch (err) {
          console.error('[SESSION EMAIL/NOTIFY ERROR]', err.message);
        }
      })();

      res.status(201).json({
        success: true,
        sessionId,
        status: 'PENDING',
        message: 'Session proposal submitted successfully. Waiting for confirmation.'
      });
    } catch (err) {
      console.error('[SESSION SCHEDULE ERROR]', err);
      res.status(500).json({ message: 'Internal server error: ' + err.message });
    }
  });

  // Respond to session proposal (Confirm / Decline)
  app.patch('/api/sessions/:id/respond', async (req, res) => {
    try {
      const sessionId = parseInt(req.params.id, 10);
      const { action, userId, note } = req.body; // action: 'CONFIRM' or 'DECLINE'

      if (!['CONFIRM', 'DECLINE'].includes(action)) {
        return res.status(400).json({ message: "Action must be 'CONFIRM' or 'DECLINE'." });
      }

      const [rows] = await pool.query(
        `SELECT s.*, 
                sp.id as student_profile_id, u_s.id as student_user_id, u_s.name as student_name, u_s.email as student_email,
                mp.id as mentor_profile_id, u_m.id as mentor_user_id, u_m.name as mentor_name, u_m.email as mentor_email
         FROM sessions s
         JOIN mentorships ms ON s.mentorship_id = ms.id
         JOIN student_profiles sp ON ms.student_id = sp.id
         JOIN users u_s ON sp.user_id = u_s.id
         JOIN mentor_profiles mp ON ms.mentor_id = mp.id
         JOIN users u_m ON mp.user_id = u_m.id
         WHERE s.id = ?`,
        [sessionId]
      );

      if (rows.length === 0) {
        return res.status(404).json({ message: 'Session not found.' });
      }

      const session = rows[0];
      const newStatus = action === 'CONFIRM' ? 'CONFIRMED' : 'DECLINED';

      await pool.query('UPDATE sessions SET status = ? WHERE id = ?', [newStatus, sessionId]);

      // Determine who updated and who to notify
      const isStudentProposed = session.proposed_by_role === 'STUDENT';
      const recipientUser = isStudentProposed
        ? { id: session.student_user_id, name: session.student_name, email: session.student_email, role: 'STUDENT' }
        : { id: session.mentor_user_id, name: session.mentor_name, email: session.mentor_email, role: 'MENTOR' };
      const updaterUser = isStudentProposed
        ? { id: session.mentor_user_id, name: session.mentor_name, email: session.mentor_email, role: 'MENTOR' }
        : { id: session.student_user_id, name: session.student_name, email: session.student_email, role: 'STUDENT' };

      // Record audit history
      await pool.query(
        `INSERT INTO session_history (session_id, action, performed_by_id, performed_by_role, note, created_at)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [sessionId, newStatus, updaterUser.id, updaterUser.role, note || `Session ${newStatus.toLowerCase()} by ${updaterUser.name}`]
      );

      // Notify
      (async () => {
        try {
          await createNotification({
            pool,
            userId: recipientUser.id,
            type: `SESSION_${newStatus}`,
            title: `Session Proposal ${newStatus === 'CONFIRMED' ? 'Confirmed' : 'Declined'}`,
            message: `${updaterUser.name} has ${newStatus.toLowerCase()} the session: "${session.topic}".`
          });

          await sendSessionStatusEmail({
            pool,
            recipient: recipientUser,
            updater: updaterUser,
            session,
            status: newStatus
          });
        } catch (err) {
          console.error('[SESSION RESPOND NOTIFY ERROR]', err.message);
        }
      })();

      res.json({ success: true, status: newStatus, message: `Session proposal ${newStatus.toLowerCase()} successfully.` });
    } catch (err) {
      console.error('[SESSION RESPOND ERROR]', err);
      res.status(500).json({ message: 'Internal server error: ' + err.message });
    }
  });

  // Reschedule session
  app.patch('/api/sessions/:id/reschedule', async (req, res) => {
    try {
      const sessionId = parseInt(req.params.id, 10);
      const rawDate = req.body.new_date || req.body.newDate;
      const reason = req.body.reason;
      const userId = req.body.userId;
      const userRole = req.body.userRole;

      if (!rawDate) {
        return res.status(400).json({ message: 'New date and time are required to reschedule.' });
      }

      const parsedNewDate = new Date(rawDate);
      if (isNaN(parsedNewDate.getTime()) || parsedNewDate < new Date()) {
        return res.status(400).json({ message: 'Please select a valid future date and time.' });
      }

      const [rows] = await pool.query(
        `SELECT s.*, 
                sp.id as student_profile_id, u_s.id as student_user_id, u_s.name as student_name, u_s.email as student_email,
                mp.id as mentor_profile_id, u_m.id as mentor_user_id, u_m.name as mentor_name, u_m.email as mentor_email
         FROM sessions s
         JOIN mentorships ms ON s.mentorship_id = ms.id
         JOIN student_profiles sp ON ms.student_id = sp.id
         JOIN users u_s ON sp.user_id = u_s.id
         JOIN mentor_profiles mp ON ms.mentor_id = mp.id
         JOIN users u_m ON mp.user_id = u_m.id
         WHERE s.id = ?`,
        [sessionId]
      );

      if (rows.length === 0) {
        return res.status(404).json({ message: 'Session not found.' });
      }

      const session = rows[0];
      const previousDate = session.session_date;

      // Update session
      await pool.query(
        `UPDATE sessions 
         SET session_date = ?, status = 'PENDING', reschedule_reason = ?, proposed_by_role = ?
         WHERE id = ?`,
        [parsedNewDate, reason || null, (userRole || 'MENTOR').toUpperCase(), sessionId]
      );

      // Record in audit history
      await pool.query(
        `INSERT INTO session_history (session_id, action, performed_by_id, performed_by_role, previous_date, new_date, note, created_at)
         VALUES (?, 'RESCHEDULED', ?, ?, ?, ?, ?, NOW())`,
        [sessionId, userId || 0, userRole || 'USER', previousDate, parsedNewDate, reason || 'Requested time reschedule']
      );

      const isStudent = (userRole || '').toUpperCase() === 'STUDENT';
      const recipientUser = isStudent
        ? { id: session.mentor_user_id, name: session.mentor_name, email: session.mentor_email, role: 'MENTOR' }
        : { id: session.student_user_id, name: session.student_name, email: session.student_email, role: 'STUDENT' };
      const updaterUser = isStudent
        ? { id: session.student_user_id, name: session.student_name, email: session.student_email, role: 'STUDENT' }
        : { id: session.mentor_user_id, name: session.mentor_name, email: session.mentor_email, role: 'MENTOR' };

      // Notify
      (async () => {
        try {
          await createNotification({
            pool,
            userId: recipientUser.id,
            type: 'SESSION_RESCHEDULED',
            title: 'Session Rescheduled',
            message: `${updaterUser.name} proposed rescheduling "${session.topic}" to ${parsedNewDate.toLocaleDateString()} at ${parsedNewDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
          });

          await sendSessionStatusEmail({
            pool,
            recipient: recipientUser,
            updater: updaterUser,
            session: { ...session, session_date: parsedNewDate, reschedule_reason: reason },
            status: 'RESCHEDULED'
          });
        } catch (err) {
          console.error('[RESCHEDULE NOTIFY ERROR]', err.message);
        }
      })();

      res.json({ success: true, message: 'Session rescheduled successfully.' });
    } catch (err) {
      console.error('[SESSION RESCHEDULE ERROR]', err);
      res.status(500).json({ message: 'Internal server error: ' + err.message });
    }
  });

  // Cancel session
  app.patch('/api/sessions/:id/cancel', async (req, res) => {
    try {
      const sessionId = parseInt(req.params.id, 10);
      const { reason, userId, userRole } = req.body;

      const [rows] = await pool.query(
        `SELECT s.*, 
                sp.id as student_profile_id, u_s.id as student_user_id, u_s.name as student_name, u_s.email as student_email,
                mp.id as mentor_profile_id, u_m.id as mentor_user_id, u_m.name as mentor_name, u_m.email as mentor_email
         FROM sessions s
         JOIN mentorships ms ON s.mentorship_id = ms.id
         JOIN student_profiles sp ON ms.student_id = sp.id
         JOIN users u_s ON sp.user_id = u_s.id
         JOIN mentor_profiles mp ON ms.mentor_id = mp.id
         JOIN users u_m ON mp.user_id = u_m.id
         WHERE s.id = ?`,
        [sessionId]
      );

      if (rows.length === 0) {
        return res.status(404).json({ message: 'Session not found.' });
      }

      const session = rows[0];

      await pool.query("UPDATE sessions SET status = 'CANCELLED' WHERE id = ?", [sessionId]);

      await pool.query(
        `INSERT INTO session_history (session_id, action, performed_by_id, performed_by_role, note, created_at)
         VALUES (?, 'CANCELLED', ?, ?, ?, NOW())`,
        [sessionId, userId || 0, userRole || 'USER', reason || 'Session cancelled']
      );

      const isStudent = (userRole || '').toUpperCase() === 'STUDENT';
      const recipientUser = isStudent
        ? { id: session.mentor_user_id, name: session.mentor_name, email: session.mentor_email, role: 'MENTOR' }
        : { id: session.student_user_id, name: session.student_name, email: session.student_email, role: 'STUDENT' };
      const updaterUser = isStudent
        ? { id: session.student_user_id, name: session.student_name, email: session.student_email, role: 'STUDENT' }
        : { id: session.mentor_user_id, name: session.mentor_name, email: session.mentor_email, role: 'MENTOR' };

      (async () => {
        try {
          await createNotification({
            pool,
            userId: recipientUser.id,
            type: 'SESSION_CANCELLED',
            title: 'Session Cancelled',
            message: `${updaterUser.name} has cancelled the session: "${session.topic}".`
          });

          await sendSessionStatusEmail({
            pool,
            recipient: recipientUser,
            updater: updaterUser,
            session,
            status: 'CANCELLED'
          });
        } catch (err) {
          console.error('[CANCEL NOTIFY ERROR]', err.message);
        }
      })();

      res.json({ success: true, message: 'Session cancelled.' });
    } catch (err) {
      console.error('[SESSION CANCEL ERROR]', err);
      res.status(500).json({ message: 'Internal server error: ' + err.message });
    }
  });

  // Mark session as COMPLETED with completion notes
  app.patch('/api/sessions/:id/complete', async (req, res) => {
    try {
      const sessionId = parseInt(req.params.id, 10);
      const { completion_notes, notes, userId, userRole } = req.body;
      const finalNotes = (completion_notes || notes || '').trim();

      const [rows] = await pool.query(
        `SELECT s.*, 
                sp.id as student_profile_id, u_s.id as student_user_id, u_s.name as student_name, u_s.email as student_email,
                mp.id as mentor_profile_id, u_m.id as mentor_user_id, u_m.name as mentor_name, u_m.email as mentor_email
         FROM sessions s
         JOIN mentorships ms ON s.mentorship_id = ms.id
         JOIN student_profiles sp ON ms.student_id = sp.id
         JOIN users u_s ON sp.user_id = u_s.id
         JOIN mentor_profiles mp ON ms.mentor_id = mp.id
         JOIN users u_m ON mp.user_id = u_m.id
         WHERE s.id = ?`,
        [sessionId]
      );

      if (rows.length === 0) {
        return res.status(404).json({ message: 'Session not found.' });
      }

      const session = rows[0];

      await pool.query(
        "UPDATE sessions SET status = 'COMPLETED', completion_notes = ?, updated_at = NOW() WHERE id = ?",
        [finalNotes || null, sessionId]
      );

      await pool.query(
        `INSERT INTO session_history (session_id, action, performed_by_id, performed_by_role, note, created_at)
         VALUES (?, 'COMPLETED', ?, ?, ?, NOW())`,
        [sessionId, userId || session.mentor_user_id, userRole || 'MENTOR', finalNotes || 'Session marked completed']
      );

      // In-app notification to student
      (async () => {
        try {
          await createNotification({
            pool,
            userId: session.student_user_id,
            type: 'SESSION_COMPLETED',
            title: 'Mentoring Session Completed',
            message: `Your mentoring session "${session.topic}" has been marked as completed.${finalNotes ? ' Notes: ' + finalNotes : ''}`
          });
        } catch (notifErr) {
          console.error('[SESSION COMPLETE NOTIFY ERROR]', notifErr.message);
        }
      })();

      res.json({ success: true, message: 'Session marked as completed successfully.', status: 'COMPLETED' });
    } catch (err) {
      console.error('[SESSION COMPLETE ERROR]', err);
      res.status(500).json({ message: 'Internal server error: ' + err.message });
    }
  });

  // Get session audit history
  app.get('/api/sessions/:id/history', async (req, res) => {
    try {
      const sessionId = parseInt(req.params.id, 10);
      const [rows] = await pool.query(
        `SELECT sh.*, u.name as performed_by_name
         FROM session_history sh
         LEFT JOIN users u ON sh.performed_by_id = u.id
         WHERE sh.session_id = ?
         ORDER BY sh.id DESC`,
        [sessionId]
      );
      res.json(rows);
    } catch (err) {
      console.error('[SESSION HISTORY ERROR]', err);
      res.status(500).json({ message: 'Failed to fetch session history' });
    }
  });

  // ==========================================
  // FEATURE D: Mentor-Controlled Mock Interview Invitations
  // ==========================================

  // Mentor invites student to mock interview
  app.post('/api/mentor/:mentorId/interviews/invite', async (req, res) => {
    try {
      const mentor = await resolveMentor(req.params.mentorId);
      if (!mentor) {
        return res.status(404).json({ message: 'Mentor not found.' });
      }

      const {
        student_id,
        title,
        interview_type,
        target_role,
        scheduled_date,
        duration_minutes,
        preparation_instructions
      } = req.body;

      if (!student_id || !interview_type || !target_role || !scheduled_date) {
        return res.status(400).json({
          message: 'student_id, interview_type, target_role, and scheduled_date are required.'
        });
      }

      // STRICT PERMISSION CHECK: Must be actively assigned to this student
      const [msRows] = await pool.query(
        `SELECT ms.*, u.id as student_user_id, u.name as student_name, u.email as student_email
         FROM mentorships ms
         JOIN student_profiles sp ON ms.student_id = sp.id
         JOIN users u ON sp.user_id = u.id
         WHERE ms.mentor_id = ? AND ms.student_id = ? AND ms.status = 'ACCEPTED'`,
        [mentor.id, student_id]
      );

      if (msRows.length === 0) {
        return res.status(403).json({
          message: 'Forbidden: You can only schedule mock interview invitations for your active assigned mentees.'
        });
      }

      const student = msRows[0];
      const parsedDate = new Date(scheduled_date);
      if (isNaN(parsedDate.getTime()) || parsedDate < new Date()) {
        return res.status(400).json({ message: 'Scheduled date must be a valid future date and time.' });
      }

      const [result] = await pool.query(
        `INSERT INTO mock_interviews 
          (student_id, mentor_id, title, interview_type, target_role, scheduled_date, duration_minutes, preparation_instructions, status, invited_by_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'INVITED', ?, NOW())`,
        [
          student_id,
          mentor.id,
          title || `${interview_type} Mock Interview`,
          interview_type,
          target_role,
          parsedDate,
          parseInt(duration_minutes, 10) || 45,
          preparation_instructions ? preparation_instructions.trim() : null,
          mentor.user_id
        ]
      );

      const interviewId = result.insertId;

      // In-app notification & Email to student
      (async () => {
        try {
          await createNotification({
            pool,
            userId: student.student_user_id,
            type: 'MOCK_INTERVIEW_INVITED',
            title: 'Mock Interview Invitation Received',
            message: `${mentor.name} has invited you to a ${interview_type} mock interview for ${target_role} on ${parsedDate.toLocaleDateString()}.`
          });

          await sendMockInterviewInviteEmail({
            pool,
            student: { id: student.student_user_id, name: student.student_name, email: student.student_email },
            mentor: { name: mentor.name },
            interview: {
              interview_type,
              target_role,
              scheduled_date: parsedDate,
              duration_minutes: parseInt(duration_minutes, 10) || 45,
              preparation_instructions
            }
          });
        } catch (err) {
          console.error('[MOCK INTERVIEW INVITE NOTIFY ERROR]', err.message);
        }
      })();

      res.status(201).json({
        success: true,
        interviewId,
        status: 'INVITED',
        message: 'Mock interview invitation sent to student successfully.'
      });
    } catch (err) {
      console.error('[MOCK INTERVIEW INVITE ERROR]', err);
      res.status(500).json({ message: 'Internal server error: ' + err.message });
    }
  });

  // Student responds to invitation (Accept or Decline)
  app.patch('/api/interviews/:id/respond', async (req, res) => {
    try {
      const interviewId = parseInt(req.params.id, 10);
      const { action, userId } = req.body; // action: 'ACCEPT' or 'DECLINE'

      const normalizedAction = (action || '').toUpperCase();
      if (!['ACCEPT', 'DECLINE', 'REJECT'].includes(normalizedAction)) {
        return res.status(400).json({ message: "Action must be 'ACCEPT', 'DECLINE', or 'REJECT'." });
      }

      const [rows] = await pool.query(
        `SELECT mi.*, 
                u_s.id as student_user_id, u_s.name as student_name, u_s.email as student_email,
                u_m.id as mentor_user_id, u_m.name as mentor_name, u_m.email as mentor_email
         FROM mock_interviews mi
         JOIN student_profiles sp ON mi.student_id = sp.id
         JOIN users u_s ON sp.user_id = u_s.id
         JOIN mentor_profiles mp ON mi.mentor_id = mp.id
         JOIN users u_m ON mp.user_id = u_m.id
         WHERE mi.id = ?`,
        [interviewId]
      );

      if (rows.length === 0) {
        return res.status(404).json({ message: 'Mock interview not found.' });
      }

      const interview = rows[0];

      // Security check: Only the invited student can respond
      if (userId && Number(userId) !== interview.student_user_id) {
        return res.status(403).json({ message: 'Forbidden: Only the invited student can respond to this interview.' });
      }

      const newStatus = normalizedAction === 'ACCEPT' ? 'ACCEPTED' : 'DECLINED';

      await pool.query('UPDATE mock_interviews SET status = ? WHERE id = ?', [newStatus, interviewId]);

      // Notify mentor
      (async () => {
        try {
          await createNotification({
            pool,
            userId: interview.mentor_user_id,
            type: `MOCK_INTERVIEW_${newStatus}`,
            title: `Mock Interview ${newStatus === 'ACCEPTED' ? 'Accepted' : 'Declined'}`,
            message: `${interview.student_name} has ${newStatus.toLowerCase()} your mock interview invitation for ${interview.interview_type}.`
          });

          await sendMockInterviewStatusEmail({
            pool,
            mentor: { id: interview.mentor_user_id, name: interview.mentor_name, email: interview.mentor_email },
            student: { id: interview.student_user_id, name: interview.student_name, email: interview.student_email },
            interview,
            status: newStatus
          });
        } catch (err) {
          console.error('[INTERVIEW RESPOND NOTIFY ERROR]', err.message);
        }
      })();

      res.json({ success: true, status: newStatus, message: `Interview invitation ${newStatus.toLowerCase()} successfully.` });
    } catch (err) {
      console.error('[INTERVIEW RESPOND ERROR]', err);
      res.status(500).json({ message: 'Internal server error: ' + err.message });
    }
  });

  // Get interview details with permission check
  app.get('/api/interviews/:id', async (req, res) => {
    try {
      const interviewId = parseInt(req.params.id, 10);
      const rawUserId = req.query.userId || req.headers['x-user-id'];
      const userId = rawUserId ? parseInt(String(rawUserId).replace(/[^0-9]/g, ''), 10) : null;

      const [rows] = await pool.query(
        `SELECT mi.*, 
                sp.id as student_profile_id, u_s.id as student_user_id, u_s.name as student_name, u_s.email as student_email,
                mp.id as mentor_profile_id, u_m.id as mentor_user_id, u_m.name as mentor_name, u_m.email as mentor_email
         FROM mock_interviews mi
         JOIN student_profiles sp ON mi.student_id = sp.id
         JOIN users u_s ON sp.user_id = u_s.id
         JOIN mentor_profiles mp ON mi.mentor_id = mp.id
         JOIN users u_m ON mp.user_id = u_m.id
         WHERE mi.id = ?`,
        [interviewId]
      );

      if (rows.length === 0) {
        return res.status(404).json({ message: 'Interview not found.' });
      }

      const interview = rows[0];

      // Authorization verification
      if (userId && interview.student_user_id !== userId && interview.mentor_user_id !== userId) {
        return res.status(403).json({ message: 'Forbidden: You do not have access to this mock interview session.' });
      }

      res.json(interview);
    } catch (err) {
      console.error('[GET INTERVIEW DETAILS ERROR]', err);
      res.status(500).json({ message: 'Server error' });
    }
  });

  // ==========================================
  // FEATURE E & F: Real Transcripts & Evidence-Based Reports
  // ==========================================

  // Save real captured speech utterances
  app.post('/api/interviews/:id/transcript', async (req, res) => {
    try {
      const interviewId = parseInt(req.params.id, 10);
      const { utterances } = req.body; // array of { speaker_role, speaker_name, text, timestamp_seconds, confidence }

      if (!Array.isArray(utterances) || utterances.length === 0) {
        return res.status(400).json({ message: 'Utterances array is required.' });
      }

      const [rows] = await pool.query('SELECT * FROM mock_interviews WHERE id = ?', [interviewId]);
      if (rows.length === 0) {
        return res.status(404).json({ message: 'Interview not found.' });
      }
      const interview = rows[0];

      // Insert all utterances into interview_transcripts
      for (const u of utterances) {
        if (!u.text || !u.text.trim()) continue;
        await pool.query(
          `INSERT INTO interview_transcripts (interview_id, speaker_role, speaker_name, text, timestamp_seconds, confidence, created_at)
           VALUES (?, ?, ?, ?, ?, ?, NOW())`,
          [
            interviewId,
            (u.speaker_role || 'STUDENT').toUpperCase(),
            u.speaker_name || 'Participant',
            u.text.trim(),
            parseInt(u.timestamp_seconds, 10) || 0,
            parseFloat(u.confidence) || 1.0
          ]
        );
      }

      // Retrieve complete ordered transcript from MySQL
      const [allTranscripts] = await pool.query(
        `SELECT * FROM interview_transcripts WHERE interview_id = ? ORDER BY timestamp_seconds ASC, id ASC`,
        [interviewId]
      );

      const combinedText = allTranscripts.map(t => `[${t.speaker_role}] ${t.speaker_name}: ${t.text}`).join('\n');

      // Generate evidence-based report from actual transcript
      const report = generateEvidenceBasedReport({
        transcriptEntries: allTranscripts,
        interviewMeta: interview
      });

      // Update mock_interviews with transcript and generated report
      await pool.query(
        `UPDATE mock_interviews 
         SET transcript_text = ?, report_data = ?, status = 'IN_PROGRESS'
         WHERE id = ?`,
        [combinedText, JSON.stringify(report), interviewId]
      );

      res.status(201).json({
        success: true,
        utterancesCount: allTranscripts.length,
        reportStatus: report.status,
        message: 'Transcript saved and evidence-based report computed successfully.'
      });
    } catch (err) {
      console.error('[SAVE TRANSCRIPT ERROR]', err);
      res.status(500).json({ message: 'Internal server error: ' + err.message });
    }
  });

  // Get transcript
  app.get('/api/interviews/:id/transcript', async (req, res) => {
    try {
      const interviewId = parseInt(req.params.id, 10);
      const [transcripts] = await pool.query(
        `SELECT * FROM interview_transcripts WHERE interview_id = ? ORDER BY timestamp_seconds ASC, id ASC`,
        [interviewId]
      );
      res.json(transcripts);
    } catch (err) {
      console.error('[GET TRANSCRIPT ERROR]', err);
      res.status(500).json({ message: 'Failed to fetch transcript.' });
    }
  });

  // Get evidence-based report
  app.get('/api/interviews/:id/report', async (req, res) => {
    try {
      const interviewId = parseInt(req.params.id, 10);
      const [rows] = await pool.query(
        `SELECT mi.*, 
                u_s.id as student_user_id, u_s.name as student_name,
                u_m.id as mentor_user_id, u_m.name as mentor_name
         FROM mock_interviews mi
         JOIN student_profiles sp ON mi.student_id = sp.id
         JOIN users u_s ON sp.user_id = u_s.id
         JOIN mentor_profiles mp ON mi.mentor_id = mp.id
         JOIN users u_m ON mp.user_id = u_m.id
         WHERE mi.id = ?`,
        [interviewId]
      );

      if (rows.length === 0) {
        return res.status(404).json({ message: 'Interview not found.' });
      }

      const interview = rows[0];
      let reportData = null;
      if (interview.report_data) {
        try {
          reportData = JSON.parse(interview.report_data);
        } catch {}
      }

      // Generate or retrieve evidence-based report
      if (!reportData) {
        const [transcripts] = await pool.query(
          `SELECT * FROM interview_transcripts WHERE interview_id = ? ORDER BY timestamp_seconds ASC, id ASC`,
          [interviewId]
        );
        reportData = generateEvidenceBasedReport({
          transcriptEntries: transcripts || [],
          interviewMeta: interview
        });
      }

      // Compute precise report state
      let reportStatus = 'NOT_STARTED';
      if (interview.is_published) {
        reportStatus = 'PUBLISHED';
      } else if (reportData?.calculatedScores) {
        reportStatus = 'READY_FOR_REVIEW';
      } else if (reportData?.status === 'INSUFFICIENT_EVIDENCE') {
        reportStatus = 'INSUFFICIENT_EVIDENCE';
      } else if (interview.status === 'IN_PROGRESS') {
        reportStatus = 'IN_PROGRESS';
      } else if (interview.status === 'COMPLETED') {
        reportStatus = 'READY_FOR_REVIEW';
      }

      const [transcripts] = await pool.query(
        `SELECT * FROM interview_transcripts WHERE interview_id = ? ORDER BY timestamp_seconds ASC, id ASC`,
        [interviewId]
      );

      // Final scores from published evaluation
      const finalScore = interview.is_published ? interview.score : (interview.score ?? null);
      const finalTechScore = interview.is_published ? interview.technical_score : (interview.technical_score ?? null);
      const finalCommScore = interview.is_published ? interview.communication_score : (interview.communication_score ?? null);
      const finalProbScore = interview.is_published ? interview.problem_solving_score : (interview.problem_solving_score ?? null);
      const finalConfScore = interview.is_published ? interview.confidence_score : (interview.confidence_score ?? null);

      res.json({
        interviewId: interview.id,
        title: interview.title || `${interview.interview_type} Mock Interview`,
        type: interview.interview_type,
        role: interview.target_role,
        scheduledDate: interview.scheduled_date,
        studentName: interview.student_name,
        mentorName: interview.mentor_name,
        status: interview.status,
        reportStatus: interview.is_published ? 'PUBLISHED' : (interview.status === 'COMPLETED' ? 'READY_FOR_REVIEW' : 'IN_PROGRESS'),
        isPublished: Boolean(interview.is_published),
        score: finalScore,
        technicalScore: finalTechScore,
        communicationScore: finalCommScore,
        problemSolvingScore: finalProbScore,
        confidenceScore: finalConfScore,
        mentorFeedback: interview.feedback,
        transcripts: transcripts || [],
        report: reportData
      });
    } catch (err) {
      console.error('[GET INTERVIEW REPORT ERROR]', err);
      res.status(500).json({ message: 'Failed to fetch interview report.' });
    }
  });

  // Mentor Review and Publish Report
  const handleMentorReview = async (req, res) => {
    try {
      const interviewId = parseInt(req.params.id, 10);
      const mentorId = req.body.mentorId;
      const technical_score = req.body.technical_score !== undefined ? Number(req.body.technical_score) : (req.body.technicalScore !== undefined ? Number(req.body.technicalScore) : null);
      const communication_score = req.body.communication_score !== undefined ? Number(req.body.communication_score) : (req.body.communicationScore !== undefined ? Number(req.body.communicationScore) : null);
      const problem_solving_score = req.body.problem_solving_score !== undefined ? Number(req.body.problem_solving_score) : (req.body.problemSolvingScore !== undefined ? Number(req.body.problemSolvingScore) : null);
      const confidence_score = req.body.confidence_score !== undefined ? Number(req.body.confidence_score) : (req.body.confidenceScore !== undefined ? Number(req.body.confidenceScore) : null);
      const feedback = req.body.feedback || req.body.overallFeedback || '';
      const action_items = req.body.action_items || req.body.actionItems;

      // Validate individual marks: each must be between 0 and 25
      if (
        technical_score === null || isNaN(technical_score) || technical_score < 0 || technical_score > 25 ||
        communication_score === null || isNaN(communication_score) || communication_score < 0 || communication_score > 25 ||
        problem_solving_score === null || isNaN(problem_solving_score) || problem_solving_score < 0 || problem_solving_score > 25 ||
        confidence_score === null || isNaN(confidence_score) || confidence_score < 0 || confidence_score > 25
      ) {
        return res.status(400).json({
          message: 'Individual marks for Technical Knowledge, Communication, Problem Solving, and Confidence must be between 0 and 25.'
        });
      }

      if (!feedback || !feedback.trim()) {
        return res.status(400).json({ message: 'Mentor feedback is required.' });
      }

      const totalScore = technical_score + communication_score + problem_solving_score + confidence_score;

      const [rows] = await pool.query(
        `SELECT mi.*, 
                sp.id as student_profile_id, u_s.id as student_user_id, u_s.name as student_name, u_s.email as student_email,
                mp.id as mentor_profile_id, u_m.id as mentor_user_id, u_m.name as mentor_name, u_m.email as mentor_email
         FROM mock_interviews mi
         JOIN student_profiles sp ON mi.student_id = sp.id
         JOIN users u_s ON sp.user_id = u_s.id
         JOIN mentor_profiles mp ON mi.mentor_id = mp.id
         JOIN users u_m ON mp.user_id = u_m.id
         WHERE mi.id = ?`,
        [interviewId]
      );

      if (rows.length === 0) {
        return res.status(404).json({ message: 'Interview not found.' });
      }

      const interview = rows[0];

      // Permission check: only allocated mentor can evaluate
      if (mentorId) {
        const resolved = await resolveMentor(mentorId);
        if (resolved && resolved.id !== interview.mentor_profile_id) {
          return res.status(403).json({ message: 'Forbidden: You are not authorized to evaluate this mock interview.' });
        }
      }

      // Fetch verbatim transcript entries to build final unadulterated report
      const [transcripts] = await pool.query(
        `SELECT * FROM interview_transcripts WHERE interview_id = ? ORDER BY timestamp_seconds ASC, id ASC`,
        [interviewId]
      );

      const finalReport = {
        studentName: interview.student_name,
        mentorName: interview.mentor_name,
        interviewDate: interview.scheduled_date,
        targetRole: interview.target_role,
        title: interview.title || `${interview.interview_type} Mock Interview`,
        totalScore,
        rubric: {
          technicalKnowledge: { score: technical_score, max: 25 },
          communication: { score: communication_score, max: 25 },
          problemSolving: { score: problem_solving_score, max: 25 },
          confidence: { score: confidence_score, max: 25 }
        },
        mentorFeedback: feedback.trim(),
        transcripts: transcripts || []
      };

      // Update mock interview
      await pool.query(
        `UPDATE mock_interviews
         SET score = ?, technical_score = ?, communication_score = ?, problem_solving_score = ?, confidence_score = ?,
             feedback = ?, status = 'COMPLETED', is_published = 1, report_status = 'PUBLISHED', report_data = ?
         WHERE id = ?`,
        [
          totalScore,
          technical_score,
          communication_score,
          problem_solving_score,
          confidence_score,
          feedback.trim(),
          JSON.stringify(finalReport),
          interviewId
        ]
      );

      // Create any action items assigned by the mentor
      if (Array.isArray(action_items) && action_items.length > 0) {
        // Find mentorship ID
        const [msRows] = await pool.query(
          'SELECT id FROM mentorships WHERE student_id = ? AND mentor_id = ? LIMIT 1',
          [interview.student_profile_id, interview.mentor_profile_id]
        );
        const mentorshipId = msRows[0]?.id || 0;

        for (const item of action_items) {
          if (!item.title || !item.title.trim()) continue;
          await pool.query(
            `INSERT INTO mentorship_actions 
              (mentorship_id, student_id, mentor_id, interview_id, title, description, created_by_role, created_by_id, assigned_to_role, due_date, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, 'MENTOR', ?, 'STUDENT', ?, 'TODO', NOW())`,
            [
              mentorshipId,
              interview.student_profile_id,
              interview.mentor_profile_id,
              interviewId,
              item.title.trim(),
              item.description ? item.description.trim() : null,
              interview.mentor_user_id,
              item.due_date ? new Date(item.due_date) : null
            ]
          );
        }
      }

      // Notify student
      (async () => {
        try {
          await createNotification({
            pool,
            userId: interview.student_user_id,
            type: 'EVALUATION_PUBLISHED',
            title: 'Mock Interview Evaluation Published',
            message: `${interview.mentor_name} has published your evaluation report for ${interview.interview_type} (Score: ${score}/100).`
          });

          await sendEvaluationPublishedEmail({
            pool,
            student: { id: interview.student_user_id, name: interview.student_name, email: interview.student_email },
            mentor: { name: interview.mentor_name },
            interview,
            score: score || 0
          });
        } catch (err) {
          console.error('[PUBLISH NOTIFY ERROR]', err.message);
        }
      })();

      res.json({ success: true, message: 'Evaluation and action items published to student successfully.' });
    } catch (err) {
      console.error('[MENTOR REVIEW ERROR]', err);
      res.status(500).json({ message: 'Internal server error: ' + err.message });
    }
  };
  app.post('/api/interviews/:id/mentor-review', handleMentorReview);
  app.patch('/api/interviews/:id/mentor-review', handleMentorReview);

  // ==========================================
  // FEATURE G: Mentorship Action Tracker API
  // ==========================================

  // Get actions
  app.get('/api/mentorship-actions', async (req, res) => {
    try {
      const student_id = req.query.student_id || req.query.studentId;
      const mentor_id = req.query.mentor_id || req.query.mentorId;
      const mentorship_id = req.query.mentorship_id || req.query.mentorshipId;

      let query = `
        SELECT ma.*, 
               u_creator.name as creator_name,
               s.topic as session_topic,
               mi.target_role as interview_target_role
        FROM mentorship_actions ma
        LEFT JOIN users u_creator ON ma.created_by_id = u_creator.id
        LEFT JOIN sessions s ON ma.session_id = s.id
        LEFT JOIN mock_interviews mi ON ma.interview_id = mi.id
        WHERE 1=1
      `;
      const params = [];

      if (mentorship_id) {
        query += ' AND ma.mentorship_id = ?';
        params.push(mentorship_id);
      } else if (student_id) {
        query += ' AND ma.student_id = ?';
        params.push(student_id);
      } else if (mentor_id) {
        query += ' AND ma.mentor_id = ?';
        params.push(mentor_id);
      }

      query += ' ORDER BY ma.id DESC';

      const [actions] = await pool.query(query, params);
      res.json(actions);
    } catch (err) {
      console.error('[GET ACTIONS ERROR]', err);
      res.status(500).json({ message: 'Failed to fetch action items.' });
    }
  });

  // Create action item
  app.post('/api/mentorship-actions', async (req, res) => {
    try {
      const {
        mentorship_id,
        student_id,
        mentor_id,
        session_id,
        interview_id,
        title,
        description,
        created_by_role,
        created_by_id,
        assigned_to_role,
        due_date
      } = req.body;

      if (!title || !title.trim()) {
        return res.status(400).json({ message: 'Action item title is required.' });
      }

      const [result] = await pool.query(
        `INSERT INTO mentorship_actions 
          (mentorship_id, student_id, mentor_id, session_id, interview_id, title, description, created_by_role, created_by_id, assigned_to_role, due_date, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'TODO', NOW())`,
        [
          mentorship_id || 0,
          student_id || 0,
          mentor_id || 0,
          session_id || null,
          interview_id || null,
          title.trim(),
          description ? description.trim() : null,
          (created_by_role || 'MENTOR').toUpperCase(),
          created_by_id || 0,
          (assigned_to_role || 'STUDENT').toUpperCase(),
          due_date ? new Date(due_date) : null
        ]
      );

      res.status(201).json({
        success: true,
        id: result.insertId,
        actionId: result.insertId,
        title: title.trim(),
        status: 'TODO',
        message: 'Action item created successfully.'
      });
    } catch (err) {
      console.error('[CREATE ACTION ERROR]', err);
      res.status(500).json({ message: 'Failed to create action item.' });
    }
  });

  // Update action item status or details
  const handleUpdateAction = async (req, res) => {
    try {
      const actionId = parseInt(req.params.id, 10);
      const { status, title, description, due_date } = req.body;

      if (status && !['TODO', 'IN_PROGRESS', 'COMPLETED'].includes(status)) {
        return res.status(400).json({ message: "Invalid status. Must be 'TODO', 'IN_PROGRESS', or 'COMPLETED'." });
      }

      if (status) {
        await pool.query('UPDATE mentorship_actions SET status = ?, updated_at = NOW() WHERE id = ?', [status, actionId]);
      }
      if (title) {
        await pool.query('UPDATE mentorship_actions SET title = ?, updated_at = NOW() WHERE id = ?', [title.trim(), actionId]);
      }
      if (description !== undefined) {
        await pool.query('UPDATE mentorship_actions SET description = ?, updated_at = NOW() WHERE id = ?', [description, actionId]);
      }
      if (due_date !== undefined) {
        await pool.query('UPDATE mentorship_actions SET due_date = ?, updated_at = NOW() WHERE id = ?', [due_date ? new Date(due_date) : null, actionId]);
      }

      res.json({ success: true, status: status || 'UPDATED', message: `Action item updated successfully.` });
    } catch (err) {
      console.error('[UPDATE ACTION ERROR]', err);
      res.status(500).json({ message: 'Failed to update action item.' });
    }
  };

  app.patch('/api/mentorship-actions/:id/status', handleUpdateAction);
  app.patch('/api/mentorship-actions/:id', handleUpdateAction);

  // Delete action item
  app.delete('/api/mentorship-actions/:id', async (req, res) => {
    try {
      const actionId = parseInt(req.params.id, 10);
      await pool.query('DELETE FROM mentorship_actions WHERE id = ?', [actionId]);
      res.json({ success: true, message: 'Action item removed.' });
    } catch (err) {
      console.error('[DELETE ACTION ERROR]', err);
      res.status(500).json({ message: 'Failed to delete action item.' });
    }
  });

  console.log('[COMMUNICATION SYSTEM] Endpoints and Socket.IO successfully attached!');
}

module.exports = {
  setupCommunicationSystem
};
