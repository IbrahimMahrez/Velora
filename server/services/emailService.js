require("dotenv").config();

const nodemailer = require("nodemailer");

const emailProvider = (process.env.EMAIL_PROVIDER || "smtp").toLowerCase();
let transporter;

if (emailProvider === "smtp") {
  transporter = nodemailer.createTransport({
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
      // Keep verification on in production; the opt-out is for local
      // development networks with a private/self-signed SMTP certificate.
      rejectUnauthorized:
        process.env.SMTP_TLS_REJECT_UNAUTHORIZED !== "false",
    },
    auth: {
      user: process.env.SMTP_USER || process.env.USER_EMAIL,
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
}

const sendEmail = async (to, subject, html) => {
  if (emailProvider === "resend") {
    if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) {
      throw new Error(
        "RESEND_API_KEY and RESEND_FROM_EMAIL are required for Resend."
      );
    }

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL,
        to: [to],
        subject,
        html,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(
        result.message || `Resend rejected the email (${response.status}).`
      );
    }

    return response.json();
  }

  if (emailProvider === "appsscript") {
    if (!process.env.APPS_SCRIPT_URL || !process.env.APPS_SCRIPT_KEY) {
      throw new Error("APPS_SCRIPT_URL and APPS_SCRIPT_KEY are required.");
    }
    const response = await fetch(process.env.APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ key: process.env.APPS_SCRIPT_KEY, to, subject, html }),
      signal: AbortSignal.timeout(15000),
    });
    if (!(await response.text()).includes("ok")) {
      throw new Error("Apps Script rejected the email.");
    }
    return { ok: true };
  }

  if (emailProvider !== "smtp") {
    throw new Error(`Unsupported EMAIL_PROVIDER: ${emailProvider}`);
  }

  return transporter.sendMail({
    from: `"Velora" <${process.env.USER_EMAIL}>`,
    to,
    subject,
    html,
  });
};

module.exports = sendEmail;
