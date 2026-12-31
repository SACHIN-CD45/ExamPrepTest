import nodemailer from 'nodemailer';
import { SystemConfig } from '../models/SystemConfig.js';
import { decryptSecret } from './cryptoVault.js';

const BRAND_FOOTER = `
  <div style="margin-top:24px;padding-top:14px;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;text-align:center;">
    <strong>Examlyn</strong> by <strong>SumioTech</strong><br/>
    Support: <a href="mailto:examlyn@sumiotech.in" style="color:#0B5CAD;text-decoration:none;">examlyn@sumiotech.in</a> • +91 9875182659
  </div>
`;

const wrapHtml = (title, bodyHtml) => `
  <div style="background:#F6F8FB;padding:24px;font-family:Inter,Arial,sans-serif;color:#0f172a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#041D3D,#0B5CAD);padding:18px 24px;color:#ffffff;">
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
      return {
        ...cfg.smtp,
        pass: decryptSecret(cfg.smtp.pass),
      };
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

export const sendAdmin2faOtpEmail = async (to, otp) => {
  const safeOtp = escapeHtml(otp);
  return sendMail({
    to,
    subject: `${safeOtp} — Examlyn Admin 2FA Security Code`,
    html: wrapHtml(
      'Two-Factor Admin Verification',
      `
        <p>Someone is signing in to the <strong>Examlyn Private Admin Console</strong>. Enter this 6-digit verification code to continue:</p>
        <div style="margin:18px 0;padding:16px;text-align:center;background:#F0FDFA;border:2px dashed #0F766E;border-radius:12px;">
          <span style="font-family:monospace;font-size:30px;font-weight:900;letter-spacing:8px;color:#0F766E;">${safeOtp}</span>
        </div>
        <p style="font-size:12px;color:#475569;">Valid for <strong>5 minutes</strong>. If you did not try to log in, change your admin password immediately.</p>
      `
    ),
  });
};

export const sendStaffInviteEmail = async (to, { name, email, tempPassword, role, designation, permissions = [], isReset = false, dashboardUrl }) => {
  const safeUrl = dashboardUrl || process.env.ADMIN_PORTAL_URL || 'https://superadmin.examlyn.in/login';
  const permHtml = permissions.length > 0
    ? `<p style="margin:10px 0 6px;"><strong>Assigned Responsibilities:</strong></p><ul style="margin:0 0 12px;padding-left:18px;color:#334155;">${permissions.map(p => `<li>${escapeHtml(String(p).replace(/_/g, ' '))}</li>`).join('')}</ul>`
    : '';

  return sendMail({
    to,
    subject: isReset
      ? 'Examlyn Staff Portal — Password Updated'
      : `Welcome to Examlyn Team — Your Staff Dashboard Credentials`,
    html: wrapHtml(
      isReset ? 'Staff Account Password Reset' : 'Your Examlyn Staff Account is Ready',
      `
        <p>Hi <strong>${escapeHtml(name || 'Team Member')}</strong>,</p>
        <p>${isReset
          ? 'Your password for the Examlyn Staff Dashboard has been updated by the Super Admin.'
          : `You have been assigned as <strong>${escapeHtml(designation || role)}</strong> (${escapeHtml(role)}) on Examlyn.`}</p>
        <div style="margin:14px 0;padding:14px 16px;background:#F8FAFC;border:1px solid #cbd5e1;border-radius:10px;font-size:12.5px;line-height:1.75;">
          <div><strong>Dashboard URL:</strong> <a href="${escapeHtml(safeUrl)}" style="color:#0F766E;font-weight:700;">${escapeHtml(safeUrl)}</a></div>
          <div><strong>Login ID (Email):</strong> <code style="background:#e2e8f0;padding:2px 6px;border-radius:4px;">${escapeHtml(email)}</code></div>
          ${tempPassword ? `<div><strong>Password:</strong> <code style="background:#e2e8f0;padding:2px 6px;border-radius:4px;">${escapeHtml(tempPassword)}</code></div>` : ''}
        </div>
        ${permHtml}
        <p style="font-size:12px;color:#64748b;">For security, please enable Two-Factor Authentication (2FA) inside Settings after signing in and do not share these credentials.</p>
        <div style="margin-top:18px;text-align:center;">
          <a href="${escapeHtml(safeUrl)}" style="display:inline-block;padding:11px 22px;background:#0F766E;color:#ffffff;font-weight:700;text-decoration:none;border-radius:10px;">Open Dashboard</a>
        </div>
      `
    ),
  });
};

export const sendStaffTaskAssignedEmail = async (to, { name, title, description, priority, dueDate, dashboardUrl }) => {
  const safeUrl = dashboardUrl || process.env.ADMIN_PORTAL_URL || 'https://superadmin.examlyn.in/staff';
  const dueText = dueDate ? new Date(dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'No fixed deadline';
  return sendMail({
    to,
    subject: `[Task Assigned] ${escapeHtml(title)}`,
    html: wrapHtml(
      'New Task Assigned to You',
      `
        <p>Hi <strong>${escapeHtml(name || 'Team Member')}</strong>, a new task has been assigned to you on Examlyn:</p>
        <div style="margin:14px 0;padding:14px 16px;background:#F8FAFC;border:1px solid #cbd5e1;border-radius:10px;font-size:12.5px;">
          <div style="font-weight:800;font-size:14px;color:#0f172a;margin-bottom:6px;">${escapeHtml(title)}</div>
          ${description ? `<p style="margin:0 0 8px;color:#334155;">${escapeHtml(description)}</p>` : ''}
          <div><strong>Priority:</strong> ${escapeHtml(priority || 'MEDIUM')} &nbsp;•&nbsp; <strong>Due:</strong> ${escapeHtml(dueText)}</div>
        </div>
        <div style="margin-top:16px;text-align:center;">
          <a href="${escapeHtml(safeUrl)}" style="display:inline-block;padding:10px 20px;background:#0F766E;color:#ffffff;font-weight:700;text-decoration:none;border-radius:10px;">Open Task Board</a>
        </div>
      `
    ),
  });
};
