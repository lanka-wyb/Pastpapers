import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '465'),
  secure: process.env.SMTP_SECURE === 'true' || true, // true for port 465
  auth: {
    user: process.env.SMTP_USER || 'askwuln@gmail.com',
    pass: process.env.SMTP_PASS || '',
  },
});

export async function sendVerificationEmail(toEmail: string, studentName: string, otpCode: string): Promise<boolean> {
  // If SMTP password is not set, skip real email sending and warn in logs
  if (!process.env.SMTP_PASS) {
    console.warn(`[SMTP Warning] SMTP_PASS is empty. Simulated sending code ${otpCode} to ${toEmail}`);
    return false;
  }

  const mailOptions = {
    from: `"University Library" <${process.env.SMTP_USER || 'askwuln@gmail.com'}>`,
    to: toEmail,
    subject: `Library Access Security Verification Code: ${otpCode}`,
    text: `Hello ${studentName},\n\nYour library verification code is: ${otpCode}\n\nThis code will expire in 5 minutes.\n\nThank you,\nUniversity Library Administration`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff; color: #1e293b;">
        <div style="text-align: center; border-bottom: 2px solid #6366f1; padding-bottom: 15px; margin-bottom: 20px;">
          <h2 style="color: #4f46e5; margin: 0; font-size: 24px;">University Library</h2>
          <p style="color: #64748b; font-size: 14px; margin: 5px 0 0 0;">Past Paper Access Security Verification</p>
        </div>
        <p style="font-size: 16px; line-height: 1.6; color: #334155;">Hello <strong>${studentName}</strong>,</p>
        <p style="font-size: 16px; line-height: 1.6; color: #334155;">A login attempt was initiated for your student portal. Please enter the following 6-digit access code on the verification screen to complete your authentication:</p>
        <div style="text-align: center; padding: 15px; background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; margin: 25px 0;">
          <span style="font-family: 'Courier New', Courier, monospace; font-size: 32px; font-weight: bold; color: #4f46e5; letter-spacing: 5px;">${otpCode}</span>
        </div>
        <p style="font-size: 14px; color: #64748b; margin-top: 20px;"><em>Note: This code will expire in 5 minutes. If you did not initiate this login request, please contact library support immediately.</em></p>
        <div style="margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 15px; text-align: center; font-size: 12px; color: #94a3b8;">
          <p style="margin: 0;">University Library Administration &copy; 2026</p>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('[SMTP Error] Failed to send email:', error);
    throw error;
  }
}

export async function sendPasswordResetEmail(toEmail: string, userName: string, resetLink: string): Promise<boolean> {
  // If SMTP password is not set, skip real email sending and warn in logs
  if (!process.env.SMTP_PASS) {
    console.warn(`[SMTP Warning] SMTP_PASS is empty. Simulated sending password reset link: ${resetLink} to ${toEmail}`);
    return false;
  }

  const mailOptions = {
    from: `"University Library" <${process.env.SMTP_USER || 'askwuln@gmail.com'}>`,
    to: toEmail,
    subject: `Reset Your Library Password`,
    text: `Hello ${userName},\n\nYou requested to reset your password. Please click the link below to set a new password:\n\n${resetLink}\n\nThis link will expire in 15 minutes.\n\nThank you,\nUniversity Library Administration`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff; color: #1e293b;">
        <div style="text-align: center; border-bottom: 2px solid #6366f1; padding-bottom: 15px; margin-bottom: 20px;">
          <h2 style="color: #4f46e5; margin: 0; font-size: 24px;">University Library</h2>
          <p style="color: #64748b; font-size: 14px; margin: 5px 0 0 0;">Password Reset Request</p>
        </div>
        <p style="font-size: 16px; line-height: 1.6; color: #334155;">Hello <strong>${userName}</strong>,</p>
        <p style="font-size: 16px; line-height: 1.6; color: #334155;">We received a request to reset the password for your library account. Click the button below to set a new password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetLink}" style="background-color: #4f46e5; color: #ffffff; padding: 12px 24px; font-weight: bold; text-decoration: none; border-radius: 8px; display: inline-block;">Reset Password</a>
        </div>
        <p style="font-size: 14px; color: #64748b; margin-top: 20px;">Or copy and paste this link in your browser:</p>
        <p style="font-size: 12px; color: #4f46e5; word-break: break-all;">${resetLink}</p>
        <p style="font-size: 14px; color: #64748b; margin-top: 20px;"><em>Note: This link will expire in 15 minutes. If you did not request this, please ignore this email.</em></p>
        <div style="margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 15px; text-align: center; font-size: 12px; color: #94a3b8;">
          <p style="margin: 0;">University Library Administration &copy; 2026</p>
        </div>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('[SMTP Error] Failed to send reset email:', error);
    throw error;
  }
}

