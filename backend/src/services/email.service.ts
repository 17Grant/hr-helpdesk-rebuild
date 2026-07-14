import nodemailer from 'nodemailer';
import { logger } from '../utils/logger';

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

const FROM = process.env.EMAIL_FROM || 'HR Helpdesk <no-reply@company.com>';
const FRONTEND = process.env.FRONTEND_URL || 'http://localhost:3000';

async function sendMail(to: string, subject: string, html: string): Promise<void> {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    logger.warn(`[Email] SMTP not configured – skipping email to ${to}: ${subject}`);
    return;
  }
  try {
    const transporter = createTransporter();
    await transporter.sendMail({ from: FROM, to, subject, html });
    logger.info(`[Email] Sent "${subject}" to ${to}`);
  } catch (err) {
    logger.error(`[Email] Failed to send to ${to}:`, err);
  }
}

function wrapHtml(content: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; background: #f5f5f5; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 32px auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
    .header { background: #1e3a5f; color: white; padding: 24px 32px; }
    .header h1 { margin: 0; font-size: 20px; }
    .body { padding: 24px 32px; color: #333; line-height: 1.6; }
    .btn { display: inline-block; margin-top: 16px; padding: 12px 24px; background: #1e3a5f; color: white; text-decoration: none; border-radius: 6px; font-weight: bold; }
    .footer { background: #f5f5f5; padding: 16px 32px; font-size: 12px; color: #888; text-align: center; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 12px; font-size: 12px; font-weight: bold; }
    .badge-open { background: #dbeafe; color: #1e40af; }
    .badge-high { background: #fee2e2; color: #991b1b; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header"><h1>HR Helpdesk</h1></div>
    <div class="body">${content}</div>
    <div class="footer">This is an automated message from HR Helpdesk. Please do not reply.</div>
  </div>
</body>
</html>`;
}

export async function sendTicketAssignedToAgent(
  agentEmail: string,
  agentName: string,
  ticketNumber: string,
  ticketTitle: string,
  employeeName: string,
  priority: string
): Promise<void> {
  const ticketUrl = `${FRONTEND}/agent/tickets/${ticketNumber}`;
  await sendMail(
    agentEmail,
    `New Ticket Assigned: ${ticketNumber}`,
    wrapHtml(`
      <p>Hi ${agentName},</p>
      <p>A new ticket has been assigned to you:</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold;width:40%">Ticket</td><td style="padding:8px">${ticketNumber}</td></tr>
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Title</td><td style="padding:8px">${ticketTitle}</td></tr>
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Employee</td><td style="padding:8px">${employeeName}</td></tr>
        <tr><td style="padding:8px;background:#f5f5f5;font-weight:bold">Priority</td><td style="padding:8px"><span class="badge badge-high">${priority}</span></td></tr>
      </table>
      <a href="${ticketUrl}" class="btn">View Ticket</a>
    `)
  );
}

export async function sendTicketAssignedToEmployee(
  employeeEmail: string,
  employeeName: string,
  ticketNumber: string,
  ticketTitle: string,
  agentName: string
): Promise<void> {
  const ticketUrl = `${FRONTEND}/employee/tickets/${ticketNumber}`;
  await sendMail(
    employeeEmail,
    `Your ticket ${ticketNumber} has been assigned`,
    wrapHtml(`
      <p>Hi ${employeeName},</p>
      <p>Your ticket <strong>${ticketNumber}: ${ticketTitle}</strong> has been assigned to <strong>${agentName}</strong>.</p>
      <p>They will review your request and get back to you shortly.</p>
      <a href="${ticketUrl}" class="btn">View Your Ticket</a>
    `)
  );
}

export async function sendTicketResolved(
  employeeEmail: string,
  employeeName: string,
  ticketNumber: string,
  ticketTitle: string,
  resolutionNote: string
): Promise<void> {
  const ticketUrl = `${FRONTEND}/employee/tickets/${ticketNumber}`;
  await sendMail(
    employeeEmail,
    `Ticket ${ticketNumber} has been resolved`,
    wrapHtml(`
      <p>Hi ${employeeName},</p>
      <p>Your ticket <strong>${ticketNumber}: ${ticketTitle}</strong> has been resolved.</p>
      <p><strong>Resolution:</strong></p>
      <blockquote style="border-left:4px solid #1e3a5f;padding-left:16px;margin:16px 0;color:#555">${resolutionNote}</blockquote>
      <p>If you have further questions, please open a new ticket.</p>
      <a href="${ticketUrl}" class="btn">View Ticket</a>
    `)
  );
}

export async function sendTicketReassigned(
  newAgentEmail: string,
  newAgentName: string,
  ticketNumber: string,
  ticketTitle: string,
  employeeName: string
): Promise<void> {
  const ticketUrl = `${FRONTEND}/agent/tickets/${ticketNumber}`;
  await sendMail(
    newAgentEmail,
    `Ticket ${ticketNumber} reassigned to you`,
    wrapHtml(`
      <p>Hi ${newAgentName},</p>
      <p>Ticket <strong>${ticketNumber}: ${ticketTitle}</strong> (submitted by ${employeeName}) has been reassigned to you.</p>
      <a href="${ticketUrl}" class="btn">View Ticket</a>
    `)
  );
}

export async function sendMLFailureAlert(
  adminEmail: string,
  ticketNumber: string,
  error: string
): Promise<void> {
  await sendMail(
    adminEmail,
    `[Alert] ML Service Unavailable – Ticket ${ticketNumber} unassigned`,
    wrapHtml(`
      <p>The ML categorization service is currently unavailable.</p>
      <p>Ticket <strong>${ticketNumber}</strong> could not be auto-categorized and has been placed in the unassigned queue.</p>
      <p><strong>Error:</strong> ${error}</p>
      <p>Please assign this ticket manually or restart the ML service.</p>
    `)
  );
}

export async function sendTestEmail(to: string): Promise<void> {
  await sendMail(
    to,
    'HR Helpdesk – Test Email',
    wrapHtml(`
      <p>This is a test email from HR Helpdesk.</p>
      <p>Your email configuration is working correctly! ✅</p>
    `)
  );
}
