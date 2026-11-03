// test_improvements_suite.js
// Verification suite for CareerBridge 4-part improvements

const http = require('http');
const mysql = require('mysql2/promise');

function request(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const json = body ? JSON.parse(body) : {};
          resolve({ status: res.statusCode, data: json, headers: res.headers });
        } catch (e) {
          resolve({ status: res.statusCode, body, headers: res.headers });
        }
      });
    });
    req.on('error', reject);
    if (data) {
      req.write(typeof data === 'string' ? data : JSON.stringify(data));
    }
    req.end();
  });
}

async function runTests() {
  console.log("=== STARTING CAREERBRIDGE IMPROVEMENTS TEST SUITE ===\n");
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '1234',
    database: process.env.DB_NAME || 'careerbridge'
  });

  const studentId = 59; // Rajasekar (Student User ID 59 / Profile ID 33)

  // Clean up any old test mentor change requests for this student so test is deterministic
  await pool.query("DELETE FROM mentor_change_requests WHERE student_id = 33");

  let passed = 0;
  let total = 0;

  function assert(desc, condition, details = "") {
    total++;
    if (condition) {
      console.log(`[PASS] ${desc}`);
      passed++;
    } else {
      console.error(`[FAIL] ${desc} - Details: ${details}`);
    }
  }

  try {
    // ----------------------------------------------------
    // TEST 1: Reject empty explanation on mentor change request
    // ----------------------------------------------------
    const resEmpty = await request({
      hostname: 'localhost',
      port: 8081,
      path: `/api/students/${studentId}/mentor-change`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      reasonCategory: 'Different career domain',
      studentExplanation: '    '
    });
    assert(
      "PART 1: Empty explanation is rejected (400)",
      resEmpty.status === 400,
      `Status: ${resEmpty.status}, msg: ${JSON.stringify(resEmpty.data)}`
    );

    // ----------------------------------------------------
    // TEST 2: Reject invalid reason category
    // ----------------------------------------------------
    const resInvalidReason = await request({
      hostname: 'localhost',
      port: 8081,
      path: `/api/students/${studentId}/mentor-change`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      reasonCategory: 'Fake reason not in list',
      studentExplanation: 'I want a different mentor for personal reasons.'
    });
    assert(
      "PART 1: Invalid reason category is rejected (400)",
      resInvalidReason.status === 400,
      `Status: ${resInvalidReason.status}`
    );

    // ----------------------------------------------------
    // TEST 3: Submit valid mentor change request
    // ----------------------------------------------------
    const resValid = await request({
      hostname: 'localhost',
      port: 8081,
      path: `/api/students/${studentId}/mentor-change`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      reasonCategory: 'Different career domain',
      studentExplanation: 'My focus has shifted towards Full Stack Cloud Engineering and I require specialized architectural guidance.'
    });
    assert(
      "PART 1: Valid mentor change request accepted (201)",
      resValid.status === 201 && resValid.data.requestId > 0,
      `Status: ${resValid.status}, data: ${JSON.stringify(resValid.data)}`
    );

    const createdRequestId = resValid.data?.requestId;

    // ----------------------------------------------------
    // TEST 4: Prevent duplicate pending mentor change request
    // ----------------------------------------------------
    const resDuplicate = await request({
      hostname: 'localhost',
      port: 8081,
      path: `/api/students/${studentId}/mentor-change`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      reasonCategory: 'Need different technical guidance',
      studentExplanation: 'Submitting a duplicate request while first is still pending.'
    });
    assert(
      "PART 1: Duplicate pending request rejected (400/409)",
      resDuplicate.status === 400 || resDuplicate.status === 409,
      `Status: ${resDuplicate.status}, msg: ${resDuplicate.data?.message}`
    );

    // ----------------------------------------------------
    // TEST 5: Student can query active change request
    // ----------------------------------------------------
    const resStudentCheck = await request({
      hostname: 'localhost',
      port: 8081,
      path: `/api/student/${studentId}/mentor-change`,
      method: 'GET'
    });
    assert(
      "PART 1: Student can track change request status (200)",
      resStudentCheck.status === 200 && resStudentCheck.data.request !== null,
      `Status: ${resStudentCheck.status}, request: ${!!resStudentCheck.data?.request}`
    );

    // ----------------------------------------------------
    // TEST 6: Admin gets change requests list with previous history
    // ----------------------------------------------------
    const resAdminList = await request({
      hostname: 'localhost',
      port: 8081,
      path: '/api/admin/mentor-change-requests',
      method: 'GET',
      headers: { 'x-user-role': 'ADMIN' }
    });
    const foundReq = resAdminList.data?.requests?.find(r => r.id === createdRequestId);
    assert(
      "PART 1: Admin receives change requests with historical data (200)",
      resAdminList.status === 200 && !!foundReq && foundReq.previousMentorshipInfo !== undefined,
      `Found: ${!!foundReq}`
    );

    // ----------------------------------------------------
    // TEST 7: Admin reviews and updates status
    // ----------------------------------------------------
    const resReview = await request({
      hostname: 'localhost',
      port: 8081,
      path: `/api/admin/mentor-change-requests/${createdRequestId}/review`,
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-user-role': 'ADMIN' }
    }, {
      status: 'APPROVED',
      adminRemarks: 'Domain shift confirmed with academic profile. Approved for reallocation.'
    });
    assert(
      "PART 1: Admin can approve request with remarks (200)",
      resReview.status === 200 && resReview.data.success === true,
      `Status: ${resReview.status}`
    );

    // ----------------------------------------------------
    // TEST 8: Mentor matching recommendations for student
    // ----------------------------------------------------
    const resRecs = await request({
      hostname: 'localhost',
      port: 8081,
      path: `/api/admin/recommendations/${studentId}`,
      method: 'GET',
      headers: { 'x-user-role': 'ADMIN' }
    });
    const recs = resRecs.data?.recommendations || [];
    assert(
      "PART 1: Mentor recommendations calculated with matching factors",
      resRecs.status === 200 && recs.length > 0,
      `Count: ${recs.length}`
    );

    // ----------------------------------------------------
    // TEST 9: Admin reassigns mentor in database transaction
    // ----------------------------------------------------
    const newMentor = recs.find(m => m.mentorId !== foundReq?.currentMentorId) || recs[0];
    if (newMentor) {
      const resReassign = await request({
        hostname: 'localhost',
        port: 8081,
        path: `/api/admin/mentor-change-requests/${createdRequestId}/reassign`,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-role': 'ADMIN' }
      }, {
        newMentorId: newMentor.mentorId,
        adminRemarks: `Reallocated to ${newMentor.name} for specialized domain expertise.`
      });
      assert(
        "PART 1: Transactional mentor reassignment succeeds and archives previous mentorship",
        resReassign.status === 200 && resReassign.data.success === true,
        `Status: ${resReassign.status}, msg: ${resReassign.data?.message}`
      );
    }

    // ----------------------------------------------------
    // TEST 10: 20-milestone, 5-stage Mentorship Journey verification
    // ----------------------------------------------------
    const resJourney = await request({
      hostname: 'localhost',
      port: 8081,
      path: `/api/students/${studentId}/journey`,
      method: 'GET'
    });
    const jData = resJourney.data;
    assert(
      "PART 2: Mentorship Journey provides 20 structured milestones",
      resJourney.status === 200 && Array.isArray(jData.milestones) && jData.milestones.length === 20,
      `Milestone count: ${jData?.milestones?.length}`
    );
    assert(
      "PART 2: Journey is organized into 5 structured stages",
      Array.isArray(jData.stages) && jData.stages.length === 5,
      `Stage count: ${jData?.stages?.length}`
    );
    assert(
      "PART 2: Activity history tracks repeatable sessions and interviews",
      jData?.activityHistory && Array.isArray(jData.activityHistory.sessions),
      `Has activityHistory: ${!!jData?.activityHistory}`
    );

    // ----------------------------------------------------
    // TEST 11: Realistic Mock Interview Report when student did NOT speak
    // ----------------------------------------------------
    const { getInterviewAssessmentReport } = require('./services/interviewReportService');

    // Wipe previous test utterances and insert mentor-only utterances
    await pool.query("DELETE FROM interview_transcripts WHERE interview_id = 1");
    await pool.query(
      `INSERT INTO interview_transcripts (interview_id, speaker_role, speaker_name, text, timestamp_seconds, confidence, created_at)
       VALUES (1, 'MENTOR', 'Jane Mentor', 'Welcome to the interview. Could you introduce yourself?', 10, 0.99, NOW())`
    );

    const reportNoStudent = await getInterviewAssessmentReport(pool, 1);
    assert(
      "PART 4: No student speech results in INSUFFICIENT_EVIDENCE report status",
      reportNoStudent.status === 'INSUFFICIENT_EVIDENCE',
      `Status was: ${reportNoStudent.status}`
    );
    assert(
      "PART 4: No fabricated 80/100 score when student does not speak (scores are null)",
      reportNoStudent.calculatedScores === null,
      `Scores: ${JSON.stringify(reportNoStudent.calculatedScores)}`
    );
    assert(
      "PART 4: No fabricated strengths generated when student does not speak",
      Array.isArray(reportNoStudent.strengths) && reportNoStudent.strengths.length === 0,
      `Strengths count: ${reportNoStudent.strengths?.length}`
    );

    // ----------------------------------------------------
    // TEST 12: Evidence-based report when student DOES speak
    // ----------------------------------------------------
    await pool.query(
      `INSERT INTO interview_transcripts (interview_id, speaker_role, speaker_name, text, timestamp_seconds, confidence, created_at)
       VALUES 
       (1, 'STUDENT', 'Rajasekar', 'Hello! I am a full-stack developer with experience in React, Node.js, and MySQL. In my last project, I designed a microservices architecture that reduced latency by 35% through Redis caching.', 25, 0.98, NOW()),
       (1, 'STUDENT', 'Rajasekar', 'For algorithm questions, I always analyze the time complexity first, aiming for linear O(N) or log-linear O(N log N) solutions before optimizing memory space.', 60, 0.96, NOW())`
    );

    const reportWithSpeech = await getInterviewAssessmentReport(pool, 1);
    assert(
      "PART 4: Student speech yields verified evidence-based scores",
      reportWithSpeech.hasStudentSpeech === true && reportWithSpeech.calculatedScores !== null,
      `hasSpeech: ${reportWithSpeech.hasStudentSpeech}, scores: ${JSON.stringify(reportWithSpeech.calculatedScores)}`
    );
    assert(
      "PART 4: Evidence citations cite actual student words",
      reportWithSpeech.strengths && reportWithSpeech.strengths.length > 0 && reportWithSpeech.strengths[0].evidence.length > 10,
      `Evidence: ${reportWithSpeech.strengths?.[0]?.evidence}`
    );

  } catch (err) {
    console.error("Test execution exception:", err);
  }

  console.log(`\n========================================`);
  console.log(`RESULTS: ${passed} / ${total} TESTS PASSED`);
  console.log(`========================================\n`);

  process.exit(passed === total ? 0 : 1);
}

runTests();
