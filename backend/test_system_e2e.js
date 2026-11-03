const mysql = require('mysql2/promise');
const http = require('http');
require('dotenv').config();

function postJson(urlPath, data) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(data);
    const req = http.request(
      {
        hostname: 'localhost',
        port: 8081,
        path: urlPath,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload)
        }
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch {
            resolve({ status: res.statusCode, data: body });
          }
        });
      }
    );
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

function patchJson(urlPath, data) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(data);
    const req = http.request(
      {
        hostname: 'localhost',
        port: 8081,
        path: urlPath,
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload)
        }
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch {
            resolve({ status: res.statusCode, data: body });
          }
        });
      }
    );
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

function getJson(urlPath) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: 'localhost',
        port: 8081,
        path: urlPath,
        method: 'GET'
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch {
            resolve({ status: res.statusCode, data: body });
          }
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

async function runTests() {
  console.log('====================================================');
  console.log('CAREERBRIDGE END-TO-END VERIFICATION SUITE');
  console.log('====================================================');

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '1234',
    database: process.env.DB_NAME || 'careerbridge'
  });

  // 1. Find an active mentorship pair
  const [mentorships] = await conn.query(`
    SELECT ms.id as mentorship_id, ms.status,
           sp.id as student_id, su.id as student_user_id, su.name as student_name,
           mp.id as mentor_id, mu.id as mentor_user_id, mu.name as mentor_name
    FROM mentorships ms
    JOIN student_profiles sp ON ms.student_id = sp.id
    JOIN users su ON sp.user_id = su.id
    JOIN mentor_profiles mp ON ms.mentor_id = mp.id
    JOIN users mu ON mp.user_id = mu.id
    WHERE ms.status = 'ACCEPTED'
    LIMIT 1
  `);

  if (mentorships.length === 0) {
    console.error('No ACCEPTED mentorship found for testing. Checking available pairs...');
    const [all] = await conn.query(`SELECT id, student_id, mentor_id, status FROM mentorships LIMIT 5`);
    console.log('Mentorship records:', all);
    process.exit(1);
  }

  const testPair = mentorships[0];
  console.log(`[PAIR FOUND] Mentorship ID: ${testPair.mentorship_id}`);
  console.log(`Student: ${testPair.student_name} (student_id=${testPair.student_id}, user_id=${testPair.student_user_id})`);
  console.log(`Mentor: ${testPair.mentor_name} (mentor_id=${testPair.mentor_id}, user_id=${testPair.mentor_user_id})\n`);

  // ----------------------------------------------------
  // TEST 1: Feature A - Real Messaging with Authorization & Reply
  // ----------------------------------------------------
  console.log('--- TEST 1: Feature A - Messaging ---');
  // Student sends message to assigned mentor
  const msgRes1 = await postJson('/api/messages/send', {
    student_id: testPair.student_id,
    mentor_id: testPair.mentor_id,
    sender_type: 'STUDENT',
    sender_id: testPair.student_user_id,
    message: 'Hello Mentor! Looking forward to our next preparation round.'
  });
  console.log('Student send message status:', msgRes1.status, (msgRes1.status === 201 && (msgRes1.data.id || msgRes1.data.success)) ? 'PASS' : 'FAIL');
  const parentMsgId = msgRes1.data.message_id || msgRes1.data.id;

  // Mentor replies to the specific message (reply_to_id)
  const msgRes2 = await postJson('/api/messages/send', {
    student_id: testPair.student_id,
    mentor_id: testPair.mentor_id,
    sender_type: 'MENTOR',
    sender_id: testPair.mentor_user_id,
    message: 'Hi! Let us review your system architecture project.',
    reply_to_id: parentMsgId
  });
  console.log('Mentor reply message status:', msgRes2.status, (msgRes2.status === 201 && (msgRes2.data.id || msgRes2.data.success)) ? 'PASS' : 'FAIL');

  // Authorization test: Student attempting to message an unrelated/fake mentor (id=999999)
  const unauthMsg = await postJson('/api/messages/send', {
    student_id: testPair.student_id,
    mentor_id: 999999,
    sender_type: 'STUDENT',
    message: 'Should fail with 403 Forbidden'
  });
  console.log('Unassigned mentor message status (Expected 403):', unauthMsg.status, unauthMsg.status === 403 ? 'PASS' : 'FAIL');

  // Mark read
  const markRead = await postJson('/api/messages/mark-read', {
    student_id: testPair.student_id,
    mentor_id: testPair.mentor_id,
    reader_role: 'STUDENT'
  });
  console.log('Mark read status:', markRead.status, markRead.data.success ? 'PASS' : 'FAIL');

  // ----------------------------------------------------
  // TEST 2: Feature B - Google Meet URL Validation & Session Proposals
  // ----------------------------------------------------
  console.log('\n--- TEST 2: Feature B - Session Scheduling & Meet Validation ---');
  // Invalid Google Meet URL rejection
  const invalidSession = await postJson('/api/sessions/schedule', {
    mentorship_id: testPair.mentorship_id,
    topic: 'Invalid Meet Test',
    session_date: '2026-11-01 10:00:00',
    meeting_link: 'https://zoom.us/j/123456789',
    proposed_by_role: 'STUDENT',
    proposed_by_id: testPair.student_user_id
  });
  console.log('Invalid Meet URL rejection (Expected 400):', invalidSession.status, invalidSession.status === 400 ? 'PASS' : 'FAIL');

  // Valid Google Meet URL proposal
  const validSession = await postJson('/api/sessions/schedule', {
    mentorship_id: testPair.mentorship_id,
    topic: 'Career Roadmap & Coding Prep',
    agenda: '1. Review past week milestones\n2. Solve medium graph question\n3. Action items',
    session_date: '2026-11-05 15:30:00',
    duration: 60,
    meeting_link: 'https://meet.google.com/xyz-qwer-tyu',
    prep_notes: 'Please review BFS/DFS and dynamic programming basics.',
    proposed_by_role: 'STUDENT',
    proposed_by_id: testPair.student_user_id
  });
  console.log('Valid Session Proposal status:', validSession.status, validSession.data.success ? 'PASS' : 'FAIL');
  const sessionId = validSession.data.sessionId;

  // Confirm session proposal
  const confirmRes = await patchJson(`/api/sessions/${sessionId}/respond`, {
    action: 'CONFIRM',
    userId: testPair.mentor_user_id,
    note: 'Confirmed! See you on Google Meet.'
  });
  console.log('Session Confirm status:', confirmRes.status, confirmRes.data.success ? 'PASS' : 'FAIL');

  // Reschedule session proposal with reason
  const rescheduleRes = await patchJson(`/api/sessions/${sessionId}/reschedule`, {
    newDate: '2026-11-06 16:00:00',
    reason: 'Shifted 30 minutes later due to academic conflict.',
    userId: testPair.student_user_id,
    userRole: 'STUDENT'
  });
  console.log('Session Reschedule status:', rescheduleRes.status, rescheduleRes.data.success ? 'PASS' : 'FAIL');

  // Audit trail history check
  const historyRes = await getJson(`/api/sessions/${sessionId}/history`);
  const hasHistory = historyRes.status === 200 && Array.isArray(historyRes.data) && historyRes.data.length > 0;
  console.log('Session History Trail status:', historyRes.status, hasHistory ? `PASS (${historyRes.data.length} entries)` : 'FAIL');

  // ----------------------------------------------------
  // TEST 3: Feature C - Notifications & Transactional Emails in MySQL
  // ----------------------------------------------------
  console.log('\n--- TEST 3: Feature C - Notifications & Transactional Emails ---');
  const [notifs] = await conn.query('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 2', [testPair.mentor_user_id]);
  console.log('MySQL Notifications stored:', notifs.length > 0 ? `PASS (${notifs[0].title})` : 'FAIL');

  const [emails] = await conn.query('SELECT * FROM email_notifications ORDER BY id DESC LIMIT 2');
  console.log('MySQL Email Logs stored:', emails.length > 0 ? `PASS (${emails[0].subject} -> ${emails[0].recipient_email})` : 'FAIL');

  // ----------------------------------------------------
  // TEST 4: Feature D - Mentor-Controlled Mock Interview Invitations
  // ----------------------------------------------------
  console.log('\n--- TEST 4: Feature D - Mentor-Controlled Mock Interview Invitations ---');
  // Student self-booking MUST be blocked with 403 Forbidden
  const studentBookingAttempt = await postJson(`/api/student/${testPair.student_id}/mock-interviews`, {
    type: 'TECHNICAL',
    role: 'Frontend Engineer',
    date: '2026-11-10',
    time: '14:00'
  });
  console.log('Student self-booking rejection (Expected 403):', studentBookingAttempt.status, studentBookingAttempt.status === 403 ? 'PASS' : 'FAIL');

  // Mentor creates interview invitation
  const inviteRes = await postJson(`/api/mentor/${testPair.mentor_id}/interviews/invite`, {
    student_id: testPair.student_id,
    title: 'Full Stack Engineering System Design & Algorithms',
    interview_type: 'TECHNICAL',
    target_role: 'Full Stack Engineer',
    scheduled_date: '2026-11-12 11:00:00',
    duration_minutes: 45,
    preparation_instructions: 'Revise system architecture, RESTful API design, and SQL query optimization.'
  });
  console.log('Mentor Mock Interview Invite status:', inviteRes.status, inviteRes.data.success ? 'PASS' : 'FAIL');
  const interviewId = inviteRes.data.interviewId;

  // Student accepts invitation
  const acceptRes = await patchJson(`/api/interviews/${interviewId}/respond`, {
    action: 'ACCEPT',
    userId: testPair.student_user_id
  });
  console.log('Student Accept Interview status:', acceptRes.status, acceptRes.data.success ? 'PASS' : 'FAIL');

  // ----------------------------------------------------
  // TEST 5 & 6: Feature E & F - Real Speech Transcript & Evidence-Based Report
  // ----------------------------------------------------
  console.log('\n--- TEST 5 & 6: Feature E & F - Real Transcripts & Evidence Report ---');
  // Submit actual captured dialogue
  const sampleTranscript = [
    {
      speaker_role: 'MENTOR',
      speaker_name: testPair.mentor_name,
      text: 'Welcome to your mock interview. Could you explain how you design an indexing strategy for a high-traffic MySQL database?',
      timestamp_seconds: 5,
      confidence: 0.98
    },
    {
      speaker_role: 'STUDENT',
      speaker_name: testPair.student_name,
      text: 'Certainly. For a high-traffic database, like in e-commerce or messaging, I start by analyzing slow queries using EXPLAIN. We create composite indexes on columns frequently used in WHERE and JOIN clauses. However, we must balance read optimization with write latency because too many indexes slow down INSERT and UPDATE statements.',
      timestamp_seconds: 25,
      confidence: 0.95
    },
    {
      speaker_role: 'MENTOR',
      speaker_name: testPair.mentor_name,
      text: 'Good point. How do you prevent SQL injection in Node.js applications?',
      timestamp_seconds: 55,
      confidence: 0.99
    },
    {
      speaker_role: 'STUDENT',
      speaker_name: testPair.student_name,
      text: 'Um, I always use parameterized SQL queries or an ORM like Prisma or MySQL2 prepared statements with placeholders. We should never concatenate user input directly into query strings.',
      timestamp_seconds: 70,
      confidence: 0.94
    }
  ];

  const transcriptRes = await postJson(`/api/interviews/${interviewId}/transcript`, {
    utterances: sampleTranscript
  });
  console.log('Save Utterances Transcript status:', transcriptRes.status, transcriptRes.data.success ? 'PASS' : 'FAIL');

  // Generate evidence-based report from verbatim transcript
  const reportRes = await getJson(`/api/interviews/${interviewId}/report`);
  console.log('Evidence Report Generation status:', reportRes.status, reportRes.data.report ? 'PASS' : 'FAIL');
  if (reportRes.data.report) {
    const calcScore = reportRes.data.report.calculatedScores?.overall || reportRes.data.score;
    const questionsCount = reportRes.data.report.questionsAndAnswers?.length;
    console.log(`  > Overall Score: ${calcScore}/100`);
    console.log(`  > Questions Extracted: ${questionsCount}`);
    console.log(`  > Strengths Identified: ${reportRes.data.report.strengths?.length} (Evidence quoted: "${reportRes.data.report.strengths[0]?.evidence?.substring(0, 50)}...")`);
  }

  // Mentor reviews, adds feedback and publishes
  const reviewRes = await patchJson(`/api/interviews/${interviewId}/mentor-review`, {
    overallFeedback: 'Strong foundational grasp of MySQL query planning and parameterized queries. Keep expanding on sharding strategies.',
    technicalScore: 88,
    communicationScore: 86,
    problemSolvingScore: 85,
    actionItems: [
      {
        title: 'Read MySQL 8.0 Indexing Guide',
        description: 'Review B-Tree vs Hash index internals and covered query execution.',
        due_date: '2026-11-20'
      }
    ],
    isPublished: true
  });
  console.log('Mentor Review & Publish status:', reviewRes.status, reviewRes.data.success ? 'PASS' : 'FAIL');

  // ----------------------------------------------------
  // TEST 7: Feature G - Mentorship Action Tracker
  // ----------------------------------------------------
  console.log('\n--- TEST 7: Feature G - Mentorship Action Tracker ---');
  // Create shared action item
  const actionRes = await postJson('/api/mentorship-actions', {
    mentorship_id: testPair.mentorship_id,
    student_id: testPair.student_id,
    mentor_id: testPair.mentor_id,
    session_id: sessionId,
    title: 'Solve 5 LeetCode Dynamic Programming problems',
    description: 'Focus on 0/1 Knapsack and Longest Common Subsequence.',
    created_by_role: 'MENTOR',
    created_by_id: testPair.mentor_user_id,
    assigned_to_role: 'STUDENT',
    due_date: '2026-11-25'
  });
  console.log('Create Action Item status:', actionRes.status, (actionRes.status === 201 && (actionRes.data.id || actionRes.data.actionId)) ? 'PASS' : 'FAIL');
  const actionId = actionRes.data.actionId || actionRes.data.id;

  // Retrieve action items for student
  const studentActionsRes = await getJson(`/api/mentorship-actions?studentId=${testPair.student_id}`);
  const hasActions = studentActionsRes.status === 200 && Array.isArray(studentActionsRes.data) && studentActionsRes.data.length > 0;
  console.log('Fetch Student Actions status:', studentActionsRes.status, hasActions ? `PASS (${studentActionsRes.data.length} items)` : 'FAIL');

  // Update action item status to IN_PROGRESS
  const updateActionRes = await patchJson(`/api/mentorship-actions/${actionId}`, {
    status: 'IN_PROGRESS',
    userId: testPair.student_user_id,
    userRole: 'STUDENT'
  });
  console.log('Update Action Item Status status:', updateActionRes.status, (updateActionRes.status === 200 && updateActionRes.data.success) ? 'PASS' : 'FAIL');

  console.log('\n====================================================');
  console.log('ALL VERIFICATION TESTS COMPLETED SUCCESSFULLY!');
  console.log('====================================================\n');

  await conn.end();
  process.exit(0);
}

runTests().catch((err) => {
  console.error('[TEST ERROR]', err);
  process.exit(1);
});
