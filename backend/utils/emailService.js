import nodemailer from 'nodemailer';
import { SystemConfig } from '../models/SystemConfig.js';

const BRAND_FOOTER = `
  <div style="margin-top:24px;padding-top:14px;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;text-align:center;">
    <strong>Examlyn</strong> by <strong>SumioTech</strong><br/>
    Support: <a href="mailto:examlyn@sumiotech.in" style="color:#0F766E;text-decoration:none;">examlyn@sumiotech.in</a> • +91 9875182659
  </div>
`;

const wrapHtml = (title, bodyHtml) => `
  <div style="background:#FAF9F6;padding:24px;font-family:Inter,Arial,sans-serif;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#0F766E,#115E59);padding:18px 24px;color:#ffffff;">
        <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;opacity:0.85;font-weight:700;">Examlyn • By SumioTech</div>
        <h2 style="margin:4px 0 0;font-size:18px;font-weight:800;">${title}</h2>
      </div>
      <div style="padding:22px 24px;font-size:13px;line-height:1.6;">
        ${bodyHtml}
        ${BRAND_FOOTER}
      </div>
    </div>
  </div>
`;

const escapeHtml = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export async function getSmtpConfig() {
  try {
    const cfg = await SystemConfig.findOne({ key: 'system_config' }).lean();
    if (cfg?.smtp?.enabled && cfg.smtp.host && cfg.smtp.user && cfg.smtp.pass) {
      return cfg.smtp;
    }
  } catch (err) {
    console.warn('[EmailService] Config read warning:', err.message);
  }
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return {
      enabled: true,
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
      fromName: process.env.SMTP_FROM_NAME || 'Examlyn by SumioTech',
      fromEmail: process.env.SMTP_FROM_EMAIL || 'examlyn@sumiotech.in',
    };
  }
  return null;
}

async function sendMail({ to, subject, html }) {
  const smtp = await getSmtpConfig();
  if (!smtp) {
    return { sent: false, reason: 'SMTP is not configured in SuperAdmin Integrations yet.' };
  }
  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: Number(smtp.port || 587),
    secure: Boolean(smtp.secure) || Number(smtp.port) === 465,
    auth: { user: smtp.user, pass: smtp.pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });

  const info = await transporter.sendMail({
    from: `"${smtp.fromName || 'Examlyn by SumioTech'}" <${smtp.fromEmail || smtp.user}>`,
    to,
    subject,
    html,
  });
  return { sent: true, messageId: info.messageId };
}

export const sendOtpEmail = async (to, otp) => {
  const safeOtp = escapeHtml(otp);
  return sendMail({
    to,
    subject: `${safeOtp} is your Examlyn login OTP`,
    html: wrapHtml(
      'Email Verification OTP',
      `
        <p>Use the one-time password below to securely sign in to your Examlyn account:</p>
        <div style="margin:18px 0;padding:16px;text-align:center;background:#F0FDFA;border:2px dashed #0F766E;border-radius:12px;">
          <span style="font-family:monospace;font-size:30px;font-weight:900;letter-spacing:8px;color:#0F766E;">${safeOtp}</span>
        </div>
        <p style="font-size:12px;color:#475569;">This OTP expires in <strong>10 minutes</strong>. Never share this code with anyone.</p>
      `
    ),
  });
};

export const sendWelcomeEmail = async (to, name) => {
  return sendMail({
    to,
    subject: 'Welcome to Examlyn by SumioTech!',
    html: wrapHtml(
      `Welcome aboard, ${escapeHtml(name || 'Aspirant')}!`,
      `
        <p>Your account on <strong>Examlyn</strong> is now active. Here is what you can explore right away:</p>
        <ul style="padding-left:18px;color:#334155;">
          <li>Timed CBT Mock Tests &amp; Daily Live Test Series</li>
          <li>Structured Video Batches &amp; Bilingual Study Notes</li>
          <li>Printable A4 OMR Booklets &amp; QR Answer Keys</li>
          <li>Instant AI Doubt Solver with photo scanning</li>
        </ul>
        <div style="margin-top:18px;text-align:center;">
          <a href="https://www.examlyn.in/user/home" style="display:inline-block;padding:11px 22px;background:#0F766E;color:#ffffff;font-weight:700;text-decoration:none;border-radius:10px;">Start Practicing Now</a>
        </div>
      `
    ),
  });
};

export const sendTestResultEmail = async (to, name, result) => {
  const accuracy = Number(result?.accuracy ?? 0).toFixed(1);
  return sendMail({
    to,
    subject: `Test Report: ${escapeHtml(result?.testTitle || 'Mock Test')} — Score ${result?.score}/${result?.totalMarks}`,
    html: wrapHtml(
      'Official Test Performance Report',
      `
        <p>Hi <strong>${escapeHtml(name || 'Aspirant')}</strong>, here is your verified scorecard summary for <strong>${escapeHtml(result?.testTitle || 'Exam')}</strong>:</p>
        <table style="width:100%;border-collapse:collapse;margin:14px 0;font-size:12px;">
          <tr>
            <td style="padding:10px;border:1px solid #e2e8f0;background:#F8FAFC;"><strong>Score</strong><br/><span style="font-size:18px;color:#0F766E;font-weight:900;">${escapeHtml(result?.score)} / ${escapeHtml(result?.totalMarks)}</span></td>
            <td style="padding:10px;border:1px solid #e2e8f0;background:#F8FAFC;"><strong>Accuracy</strong><br/><span style="font-size:18px;color:#059669;font-weight:900;">${escapeHtml(accuracy)}%</span></td>
            <td style="padding:10px;border:1px solid #e2e8f0;background:#F8FAFC;"><strong>Rank</strong><br/><span style="font-size:18px;color:#D97706;font-weight:900;">#${escapeHtml(result?.allIndiaRank || 1)}</span></td>
          </tr>
        </table>
        <p style="font-size:12px;color:#475569;">Correct: <strong>${escapeHtml(result?.correctCount ?? 0)}</strong> • Wrong: <strong>${escapeHtml(result?.wrongCount ?? 0)}</strong> • Skipped: <strong>${escapeHtml(result?.skippedCount ?? 0)}</strong></p>
        <div style="margin-top:16px;text-align:center;">
          <a href="https://www.examlyn.in/user/results" style="display:inline-block;padding:10px 20px;background:#0F766E;color:#ffffff;font-weight:700;text-decoration:none;border-radius:10px;">View Detailed Solutions</a>
        </div>
      `
    ),
  });
};

export const sendPaymentSuccessEmail = async (to, name, payment) => {
  return sendMail({
    to,
    subject: `Payment Confirmed: ₹${escapeHtml(payment?.amount)} — ${escapeHtml(payment?.itemName)}`,
    html: wrapHtml(
      'Payment Receipt & Access Unlocked',
      `
        <p>Hi <strong>${escapeHtml(name || 'Aspirant')}</strong>, we have verified your payment on Examlyn.</p>
        <div style="padding:14px;border-radius:10px;background:#ECFDF5;border:1px solid #A7F3D0;margin:14px 0;font-size:12px;">
          <div><strong>Item:</strong> ${escapeHtml(payment?.itemName)}</div>
          <div><strong>Amount Paid:</strong> ₹${escapeHtml(payment?.amount)}</div>
          <div><strong>Reference / UTR:</strong> <code>${escapeHtml(payment?.utr || '-')}</code></div>
          <div><strong>Status:</strong> APPROVED &amp; ACTIVE</div>
        </div>
        <div style="margin-top:16px;text-align:center;">
          <a href="https://www.examlyn.in/user/home" style="display:inline-block;padding:10px 20px;background:#0F766E;color:#ffffff;font-weight:700;text-decoration:none;border-radius:10px;">Open Examlyn Dashboard</a>
        </div>
      `
    ),
  });
};

export const sendTestSmtpEmail = async (to) => {
  return sendMail({
    to,
    subject: 'Examlyn SMTP Test — Working!',
    html: wrapHtml(
      'SMTP Connection Verified',
      `<p>Congratulations! Your SMTP settings configured in Examlyn SuperAdmin are working cleanly.</p>`
    ),
  });
};
