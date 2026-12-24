import nodemailer from "nodemailer";
import config from "../../config/index.js";

let transporter;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.mail.host,
      port: config.mail.port,
      secure: config.mail.port === 465,
      auth: { user: config.mail.user, pass: config.mail.pass },
    });
  }
  return transporter;
};

/**
 * Sending is best effort: a missing SMTP account must not break signup or a
 * password reset. Without credentials the message is logged instead of sent,
 * which is how the local demo flow gets its codes.
 */
export const sendEmail = async ({ to, subject, html, text }) => {
  if (!config.mail.configured) {
    console.log(`[mail] skipped (no SMTP configured): to=${to} subject="${subject}"`);
    return { skipped: true };
  }
  try {
    await getTransporter().sendMail({
      from: `Saraha <${config.mail.from}>`,
      to,
      subject,
      html,
      text,
    });
    return { sent: true };
  } catch (error) {
    console.error(`[mail] failed to send "${subject}" to ${to}: ${error.message}`);
    return { skipped: true, error: error.message };
  }
};

export default sendEmail;
