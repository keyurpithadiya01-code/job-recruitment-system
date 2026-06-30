import nodemailer from 'nodemailer'

function hasRequiredSmtpConfig() {
  return (
    typeof process.env.SMTP_HOST === 'string' &&
    process.env.SMTP_HOST.length > 0 &&
    typeof process.env.SMTP_USER === 'string' &&
    process.env.SMTP_USER.length > 0 &&
    typeof process.env.SMTP_PASS === 'string' &&
    process.env.SMTP_PASS.length > 0
  )
}

export async function sendRejectionFeedbackEmail({
  to,
  candidateName,
  jobTitle,
  matchScore,
  missingSkills,
  feedbackText,
}) {
  if (!to) return
  if (!hasRequiredSmtpConfig()) {
    console.warn('[email] SMTP not configured; skipping feedback email.')
    return
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  })

  const from = process.env.SMTP_FROM ?? process.env.SMTP_USER
  const safeMissing = Array.isArray(missingSkills) ? missingSkills.join(', ') : ''

  const subject = `Your application update: ${jobTitle}`

  const textBody = [
    `Hi ${candidateName ?? 'there'},`,
    '',
    `Thank you for your application.`,
    '',
    `Role: ${jobTitle}`,
    `Match score: ${matchScore ?? 0}%`,
    safeMissing ? `Missing skills (high level): ${safeMissing}` : `Missing skills: none detected`,
    '',
    'AI feedback:',
    feedbackText ?? '',
    '',
    'Note: This feedback is generated from your resume keywords compared with job requirements.',
  ].join('\n')

  const htmlBody = `
    <p>Hi ${candidateName ?? 'there'},</p>
    <p>Thank you for your application.</p>
    <ul>
      <li><strong>Role:</strong> ${jobTitle}</li>
      <li><strong>Match score:</strong> ${matchScore ?? 0}%</li>
      <li><strong>Missing skills:</strong> ${safeMissing || 'none detected'}</li>
    </ul>
    <p><strong>AI feedback:</strong></p>
    <pre style="white-space: pre-wrap; font-family: inherit;">${String(feedbackText ?? '')}</pre>
    <p style="color: #555; font-size: 12px;">
      Note: This feedback is generated from your resume keywords compared with job requirements.
    </p>
  `

  await transporter.sendMail({
    from,
    to,
    subject,
    text: textBody,
    html: htmlBody,
  })
}

