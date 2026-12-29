const nodemailer = require('nodemailer');
const Settings = require('../models/Settings');

let transporter = null;

const getSmtpConfig = async () => {
  const settings = await Settings.findOne();
  const smtp = settings?.smtp || {};

  const user = (process.env.SMTP_USER || smtp.user || '').trim();
  // Gmail app passwords may be pasted with spaces — strip them
  const pass = (process.env.SMTP_PASS || smtp.pass || '').replace(/\s+/g, '');

  return {
    host: process.env.SMTP_HOST || smtp.host || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || smtp.port || 587, 10),
    secure: process.env.SMTP_SECURE === 'true' || smtp.secure || false,
    user,
    pass,
    fromEmail: process.env.SMTP_FROM || smtp.fromEmail || user,
    fromName: smtp.fromName || settings?.companyName || 'EWMS',
  };
};

const getTransporter = async () => {
  if (transporter) return transporter;

  const config = await getSmtpConfig();

  if (!config.user || !config.pass) {
    throw new Error('SMTP is not configured. Set SMTP_USER and SMTP_PASS in backend/.env');
  }

  transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });

  return transporter;
};

const resetTransporter = () => {
  transporter = null;
};

const sendEmail = async ({ to, subject, html, text }) => {
  const config = await getSmtpConfig();
  const transport = await getTransporter();

  await transport.sendMail({
    from: `"${config.fromName}" <${config.fromEmail}>`,
    to,
    subject,
    html,
    text,
  });

  return true;
};

//OLD EMAIL TEMPLATE
/*const sendWelcomeEmail = async (employee, username, password, loginUrl) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #1565c0;">Welcome to Company</h2>
      <p>Hello <strong>${employee.name}</strong>,</p>
      <p>Your account has been created.</p>
      <table style="border-collapse: collapse; margin: 20px 0;">
        <tr><td style="padding: 8px; font-weight: bold;">Username:</td><td style="padding: 8px;">${username}</td></tr>
        <tr><td style="padding: 8px; font-weight: bold;">Password:</td><td style="padding: 8px;">${password}</td></tr>
        <tr><td style="padding: 8px; font-weight: bold;">Login URL:</td><td style="padding: 8px;"><a href="${loginUrl}">${loginUrl}</a></td></tr>
      </table>
      <p style="color: #d32f2f;"><strong>Please change password after first login.</strong></p>
      <p>Best regards,<br/>HR Team</p>
    </div>
  `;
  return sendEmail({ to: employee.email, subject: 'Welcome to Company', html });
};*/


const sendWelcomeEmail = async (employee, username, password, loginUrl) => {
  // Escape dynamic values before inserting them into HTML
  const escapeHtml = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[char]);

  const safeName = escapeHtml(employee.name);
  const safeUsername = escapeHtml(username);
  const safePassword = escapeHtml(password);
  const safeLoginUrl = escapeHtml(loginUrl);

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px;
                margin: 20px auto; padding: 25px;
                border: 1px solid #e5e7eb; border-radius: 10px;
                color: #333;">

      <div style="background-color: #1565c0; padding: 20px;
                  text-align: center; border-radius: 8px;">
        <h1 style="color: white; margin: 0;">MUTHURA.IN</h1>
        <p style="color: white; margin-bottom: 0;">
          Employee Work Management System
        </p>
      </div>

      <h2 style="color: #1565c0;">Welcome to MUTHURA.IN!</h2>

      <p>Hello <strong>${safeName}</strong>,</p>

      <p>
        Your employee account has been successfully created.
        Below are your temporary login credentials.
      </p>

      <table style="width: 100%; border-collapse: collapse;
                    margin: 20px 0;">
        <tr>
          <td style="padding: 12px; background: #f3f4f6;">
            <strong>Username</strong>
          </td>
          <td style="padding: 12px;">${safeUsername}</td>
        </tr>

        <tr>
          <td style="padding: 12px; background: #f3f4f6;">
            <strong>Temporary Password</strong>
          </td>
          <td style="padding: 12px;">${safePassword}</td>
        </tr>
      </table>

      <div style="text-align: center; margin: 30px 0;">
        <a href="${safeLoginUrl}"
           style="background-color: #1565c0; color: white;
                  padding: 12px 25px; text-decoration: none;
                  border-radius: 6px; font-weight: bold;">
          Login to EWMS
        </a>
      </div>

      <div style="background-color: #fff7ed; padding: 15px;
                  border-left: 4px solid #f59e0b;">
        <strong>Important Security Instructions</strong>
        <p>
          This is a temporary password. You must change it
          immediately after your first successful login.
        </p>
        <p>
          Never share your password with anyone.
        </p>
      </div>

      <p style="margin-top: 25px;">
        If you have trouble accessing your account,
        please contact your administrator.
      </p>

      <p>
        Best regards,<br/>
        <strong>MUTHURA.IN HR Team</strong>
      </p>

      <hr style="border: 0; border-top: 1px solid #e5e7eb;"/>

      <p style="font-size: 12px; color: #777; text-align: center;">
        This is an automated email from MUTHURA.IN EWMS.
        Please do not reply.
      </p>
    </div>
  `;

  const text = `
Welcome to MUTHURA.IN!

Hello ${employee.name},

Your employee account has been created.

Username: ${username}
Temporary Password: ${password}
Login URL: ${loginUrl}

IMPORTANT:
You must change your temporary password immediately
after your first successful login.

Never share your password with anyone.

Best regards,
MUTHURA.IN HR Team
  `;

  return sendEmail({
    to: employee.email,
    subject: 'Welcome to MUTHURA.IN - Your EWMS Account Details',
    html,
    text,
  });
};


const sendOTPEmail = async (user, otp) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #1565c0;">Password Reset OTP</h2>
      <p>Hello <strong>${user.name}</strong>,</p>
      <p>Your OTP for password reset is:</p>
      <h1 style="letter-spacing: 8px; color: #1565c0;">${otp}</h1>
      <p>This OTP expires in 10 minutes.</p>
      <p>If you did not request this, please ignore this email.</p>
    </div>
  `;
  return sendEmail({ to: user.email, subject: 'Password Reset OTP', html });
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendOTPEmail,
  resetTransporter,
};
