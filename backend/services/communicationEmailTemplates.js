const { sendAndLogEmail } = require('./emailService');

function generateEmailTemplate({ title, recipientName, headline, details, actionText, actionUrl, footerNote }) {
  const detailRows = details
    .map(
      d => `
      <tr>
        <td style="padding: 8px 12px; font-weight: 600; color: #475569; width: 140px; border-bottom: 1px solid #f1f5f9;">${d.label}</td>
        <td style="padding: 8px 12px; color: #0f172a; border-bottom: 1px solid #f1f5f9;">${d.value}</td>
      </tr>
    `
    )
    .join('');

  const actionButton = actionUrl
    ? `
      <div style="margin: 24px 0; text-align: center;">
        <a href="${actionUrl}" style="background-color: #2563eb; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block; box-shadow: 0 2px 4px rgba(37,99,235,0.2);">
          ${actionText || 'View in CareerBridge'}
        </a>
      </div>
    `
    : '';

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); padding: 24px; color: #ffffff;">
        <h2 style="margin: 0; font-size: 20px; font-weight: 700; color: #38bdf8;">CareerBridge</h2>
        <p style="margin: 4px 0 0; font-size: 13px; color: #94a3b8;">${title}</p>
      </div>
      <div style="padding: 24px;">
        <p style="font-size: 15px; color: #1e293b; margin: 0 0 12px;">Hello <strong>${recipientName}</strong>,</p>
        <p style="font-size: 14px; color: #334155; line-height: 1.5; margin: 0 0 16px;">${headline}</p>

        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; background: #f8fafc; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;">
          ${detailRows}
        </table>

        ${actionButton}

        ${footerNote ? `<p style="font-size: 12px; color: #64748b; margin-top: 20px; border-top: 1px solid #e2e8f0; padding-top: 12px;">${footerNote}</p>` : ''}
      </div>
      <div style="background: #f1f5f9; padding: 16px; text-align: center; font-size: 11px; color: #64748b;">
        This is an automated notification from CareerBridge Mentorship Platform. Please do not reply directly to this email.
      </div>
    </div>
  `;
}

async function sendSessionProposalEmail({ pool, recipient, proposer, session, mentorshipId }) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const roleUrl = recipient.role === 'MENTOR' ? `${frontendUrl}/mentor/sessions` : `${frontendUrl}/student/sessions`;

  const html = generateEmailTemplate({
    title: 'New Mentoring Session Proposal',
    recipientName: recipient.name,
    headline: `<strong>${proposer.name}</strong> has proposed a new 1-on-1 mentoring session with you.`,
    details: [
      { label: 'Topic / Title', value: session.topic || 'Mentoring Session' },
      { label: 'Date & Time', value: new Date(session.session_date).toLocaleString() },
      { label: 'Duration', value: `${session.duration || 45} minutes` },
      { label: 'Agenda', value: session.agenda || 'Discussion and guidance' },
      { label: 'Google Meet', value: `<a href="${session.meeting_link}" target="_blank" style="color: #2563eb;">${session.meeting_link}</a>` },
      ...(session.prep_notes ? [{ label: 'Prep Notes', value: session.prep_notes }] : [])
    ],
    actionText: 'Review Session Proposal',
    actionUrl: roleUrl,
    footerNote: 'Please sign in to confirm or decline this session proposal.'
  });

  return sendAndLogEmail({
    pool,
    userId: recipient.id,
    to: recipient.email,
    type: 'SESSION_PROPOSED',
    subject: `Mentoring Session Proposal: "${session.topic}" with ${proposer.name}`,
    html,
    text: `${proposer.name} proposed a session: "${session.topic}" on ${new Date(session.session_date).toLocaleString()}. Review at ${roleUrl}`
  });
}

async function sendSessionStatusEmail({ pool, recipient, updater, session, status }) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const roleUrl = recipient.role === 'MENTOR' ? `${frontendUrl}/mentor/sessions` : `${frontendUrl}/student/sessions`;

  const statusMessages = {
    CONFIRMED: {
      headline: `<strong>${updater.name}</strong> has accepted and confirmed the mentoring session proposal.`,
      subject: `Session Confirmed: "${session.topic}"`,
      actionText: 'Open Sessions Dashboard'
    },
    DECLINED: {
      headline: `<strong>${updater.name}</strong> was unable to accept the proposed session time.`,
      subject: `Session Declined: "${session.topic}"`,
      actionText: 'Schedule Alternative Time'
    },
    CANCELLED: {
      headline: `<strong>${updater.name}</strong> has cancelled the mentoring session.`,
      subject: `Session Cancelled: "${session.topic}"`,
      actionText: 'View Sessions'
    },
    RESCHEDULED: {
      headline: `<strong>${updater.name}</strong> has proposed to reschedule the mentoring session.`,
      subject: `Session Rescheduled: "${session.topic}"`,
      actionText: 'Review New Time'
    }
  };

  const config = statusMessages[status] || {
    headline: `The mentoring session status was updated to ${status}.`,
    subject: `Session Status Update: "${session.topic}"`,
    actionText: 'View Session'
  };

  const details = [
    { label: 'Topic', value: session.topic },
    { label: 'Scheduled Date', value: new Date(session.session_date).toLocaleString() },
    { label: 'Status', value: `<strong>${status}</strong>` },
    ...(session.meeting_link ? [{ label: 'Meeting Link', value: `<a href="${session.meeting_link}" target="_blank" style="color: #2563eb;">${session.meeting_link}</a>` }] : []),
    ...(session.reschedule_reason ? [{ label: 'Reason / Note', value: session.reschedule_reason }] : [])
  ];

  const html = generateEmailTemplate({
    title: `Mentorship Session Update: ${status}`,
    recipientName: recipient.name,
    headline: config.headline,
    details,
    actionText: config.actionText,
    actionUrl: roleUrl
  });

  return sendAndLogEmail({
    pool,
    userId: recipient.id,
    to: recipient.email,
    type: `SESSION_${status}`,
    subject: config.subject,
    html,
    text: `${config.headline}. Session: ${session.topic} on ${new Date(session.session_date).toLocaleString()}. Check ${roleUrl}`
  });
}

async function sendMockInterviewInviteEmail({ pool, student, mentor, interview }) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const actionUrl = `${frontendUrl}/student/interviews`;

  const html = generateEmailTemplate({
    title: 'Mock Interview Invitation',
    recipientName: student.name,
    headline: `Your mentor <strong>${mentor.name}</strong> has invited you to a formal Live Mock Interview.`,
    details: [
      { label: 'Interview Type', value: interview.interview_type },
      { label: 'Target Job Role', value: interview.target_role },
      { label: 'Scheduled Time', value: new Date(interview.scheduled_date).toLocaleString() },
      { label: 'Duration', value: `${interview.duration_minutes || 45} minutes` },
      ...(interview.preparation_instructions ? [{ label: 'Instructions', value: interview.preparation_instructions }] : [])
    ],
    actionText: 'View Invitation & Accept',
    actionUrl,
    footerNote: 'Please accept the invitation prior to the scheduled start time. Device permissions (camera & microphone) will be verified before joining.'
  });

  return sendAndLogEmail({
    pool,
    userId: student.id,
    to: student.email,
    type: 'MOCK_INTERVIEW_INVITED',
    subject: `Mock Interview Invitation: ${interview.interview_type} (${interview.target_role})`,
    html,
    text: `Your mentor ${mentor.name} invited you to a ${interview.interview_type} mock interview for ${interview.target_role} on ${new Date(interview.scheduled_date).toLocaleString()}. Review at ${actionUrl}`
  });
}

async function sendMockInterviewStatusEmail({ pool, mentor, student, interview, status }) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const actionUrl = `${frontendUrl}/mentor/interviews`;

  const statusText = status === 'ACCEPTED' ? 'accepted' : 'declined';
  const html = generateEmailTemplate({
    title: `Mock Interview ${status}`,
    recipientName: mentor.name,
    headline: `Student <strong>${student.name}</strong> has ${statusText} your mock interview invitation.`,
    details: [
      { label: 'Interview', value: `${interview.interview_type} (${interview.target_role})` },
      { label: 'Scheduled Time', value: new Date(interview.scheduled_date).toLocaleString() },
      { label: 'Current Status', value: `<strong>${status}</strong>` }
    ],
    actionText: 'Open Interview Management',
    actionUrl
  });

  return sendAndLogEmail({
    pool,
    userId: mentor.id,
    to: mentor.email,
    type: `MOCK_INTERVIEW_${status}`,
    subject: `Mock Interview ${status}: ${student.name}`,
    html,
    text: `Student ${student.name} has ${statusText} the mock interview invitation for ${interview.interview_type} on ${new Date(interview.scheduled_date).toLocaleString()}.`
  });
}

async function sendEvaluationPublishedEmail({ pool, student, mentor, interview, score }) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const actionUrl = `${frontendUrl}/student/interviews/evaluation`;

  const html = generateEmailTemplate({
    title: 'Mock Interview Evaluation Published',
    recipientName: student.name,
    headline: `Your mentor <strong>${mentor.name}</strong> has reviewed your mock interview transcript and published your detailed evidence-based performance report.`,
    details: [
      { label: 'Interview', value: `${interview.interview_type} · ${interview.target_role}` },
      { label: 'Overall Score', value: `<span style="font-size: 16px; font-weight: 700; color: #2563eb;">${score}/100</span>` },
      { label: 'Evaluated By', value: mentor.name }
    ],
    actionText: 'View Detailed Report & Feedback',
    actionUrl,
    footerNote: 'Review your strengths, growth areas, practice exercises, and personalized action items in your CareerBridge dashboard.'
  });

  return sendAndLogEmail({
    pool,
    userId: student.id,
    to: student.email,
    type: 'EVALUATION_PUBLISHED',
    subject: `Mock Interview Evaluation Ready: Score ${score}/100`,
    html,
    text: `Mentor ${mentor.name} published your mock interview evaluation with score ${score}/100. View report at ${actionUrl}`
  });
}

async function sendMessageNotificationEmail({ pool, recipient, sender, previewText }) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const roleUrl = recipient.role === 'MENTOR' ? `${frontendUrl}/mentor/messages` : `${frontendUrl}/student/messages`;

  const html = generateEmailTemplate({
    title: 'New Message Received',
    recipientName: recipient.name,
    headline: `You received a new message from <strong>${sender.name}</strong> on CareerBridge.`,
    details: [
      { label: 'Sender', value: sender.name },
      { label: 'Message Preview', value: `<em>"${previewText.length > 140 ? previewText.slice(0, 140) + '...' : previewText}"</em>` }
    ],
    actionText: 'Reply in CareerBridge',
    actionUrl: roleUrl,
    footerNote: 'Sign in to read the full conversation and reply in real-time.'
  });

  return sendAndLogEmail({
    pool,
    userId: recipient.id,
    to: recipient.email,
    type: 'NEW_MESSAGE',
    subject: `New Message from ${sender.name}`,
    html,
    text: `You have a new message from ${sender.name}: "${previewText}". Reply at ${roleUrl}`
  });
}

module.exports = {
  sendSessionProposalEmail,
  sendSessionStatusEmail,
  sendMockInterviewInviteEmail,
  sendMockInterviewStatusEmail,
  sendEvaluationPublishedEmail,
  sendMessageNotificationEmail
};
