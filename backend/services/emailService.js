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

const sendWelcomeEmail = async (employee, username, password, loginUrl) => {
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
