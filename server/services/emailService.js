require("dotenv").config();

const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === "true",
  pool: true,
  maxConnections: 3,
  maxMessages: 100,
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 20000,
  tls: {
    // Some local networks intercept SMTP with a private/self-signed CA.
    // Keep verification on unless the SMTP-only workaround is enabled in .env.
    rejectUnauthorized:
      process.env.SMTP_TLS_REJECT_UNAUTHORIZED !== "false",
  },
  auth: {
    user: process.env.USER_EMAIL,
    pass: process.env.USER_APP,
  },
});

transporter.verify((error) => {
  if (error) {
    console.error("SMTP connection failed:", error.message);
  } else {
    console.log("SMTP server is ready");
  }
});

const sendEmail = async (to, subject, html) => {
  return transporter.sendMail({
    from: `"Velora" <${process.env.USER_EMAIL}>`,
    to,
    subject,
    html,
  });
};

module.exports = sendEmail;
