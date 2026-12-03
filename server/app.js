
const express = require("express");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Joi = require("joi");
const helmet = require("helmet");
const cors = require("cors");
const path = require("path");
const rateLimit = require("express-rate-limit");
const { verifytoken } = require("./middlewares/verifyToken");
const requireVerified = require("./middlewares/requireVerified");
const verified = [verifytoken, requireVerified];

const makeLimiter = (windowMs, max) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many attempts, please try again later.",
    },
  });

const registerLimiter = makeLimiter(60 * 60 * 1000, 10);
const verifyEmailLimiter = makeLimiter(15 * 60 * 1000, 10);
const resetLimiter = makeLimiter(15 * 60 * 1000, 10);
const aiLimiter = makeLimiter(60 * 1000, 20);
const uploadLimiter = makeLimiter(60 * 1000, 30);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts, please try again later.",
  },
});

// ======================================================
// MIDDLEWARES
// ======================================================

const { notFound, errorHandler } = require("./middlewares/errors");

// ======================================================
// ROUTES
// ======================================================

const planRoutes = require("./routes/plan");
const userPlanRoutes = require("./routes/userPlan");
const expensesRoutes = require("./routes/expenses");
const adminRoutes = require("./routes/admin");

// ======================================================
// LOAD ENVIRONMENT VARIABLES
// ======================================================

dotenv.config();

// ======================================================
// INIT
// ======================================================

const app = express();

// Render sits behind exactly one proxy: use the real client IP for rate limits.
app.set("trust proxy", 1);
app.disable("x-powered-by");

// Helmet first so /health, CORS preflights and errors also get the headers.
app.use(
  helmet({
    crossOriginResourcePolicy: false,
  })
);

// ======================================================
// CORS
// ======================================================

const FRONTEND_URLS = (
  process.env.FRONTEND_URL ||
  "http://localhost:5173,http://localhost:8081,exp://localhost:8081,http://10.0.2.2:8000,http://192.168.1.0/24"
)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without Origin
    // Example: Postman / server-to-server
    if (!origin) {
      return callback(null, true);
    }

    if (FRONTEND_URLS.includes(origin)) {
      return callback(null, true);
    }

    return callback(
      new Error(`CORS blocked origin: ${origin}`)
    );
  },

  credentials: true,

  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS",
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "Cache-Control",
    "Pragma",
  ],

  optionsSuccessStatus: 204,
};

// CORS middleware
app.use(cors(corsOptions));

// Explicitly handle preflight requests
app.options(/.*/, cors(corsOptions));

app.get("/health", (_req, res) => {
  const databaseReady = mongoose.connection.readyState === 1;

  res
    .status(databaseReady ? 200 : 503)
    .json({ status: databaseReady ? "ok" : "unavailable" });
});

// ======================================================
// BODY PARSERS
// ======================================================

app.use(express.json({ limit: "8mb" }));

app.use(
  express.urlencoded({
    extended: false,
  })
);

// ======================================================
// STATIC FILES
// ======================================================

// Uploaded images are private. Verify the caller owns the avatar or bill
// before sending bytes; never expose the upload directory as a static mount.
app.get("/files/:filename", verifytoken, async (req, res, next) => {
  try {
    const filename = path.basename(req.params.filename || "");
    if (!/^[a-f0-9]{32}\.(jpg|jpeg|png|webp|gif|heic|heif)$/i.test(filename)) {
      return res.status(404).json({ message: "File not found" });
    }

    const storedPaths = [`/uploads/${filename}`, `/files/${filename}`];
    const User = require("./models/User");
    const Bill = require("./models/Bills");
    const isAdmin = req.user.isAdmin === true;
    const [userOwnsAvatar, billExists] = await Promise.all([
      User.exists({ ...(isAdmin ? {} : { _id: req.user._id }), avatar: { $in: storedPaths } }),
      Bill.exists({ ...(isAdmin ? {} : { user: req.user._id }), billImage: { $in: storedPaths } }),
    ]);

    if (!userOwnsAvatar && !billExists) {
      return res.status(404).json({ message: "File not found" });
    }

    const uploadRoot = path.resolve(process.env.UPLOADS_DIR || path.join(__dirname, "uploads"));
    const filePath = path.resolve(uploadRoot, filename);
    if (!filePath.startsWith(`${uploadRoot}${path.sep}`)) {
      return res.status(404).json({ message: "File not found" });
    }

    res.set({
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });
    return res.sendFile(filePath, (error) => {
      if (!error || res.headersSent) return;
      if (error.code === "ENOENT") {
        return res.status(404).json({ message: "File not found" });
      }
      return next(error);
    });
  } catch (error) {
    next(error);
  }
});

// ======================================================
// VIEW ENGINE
// ======================================================

app.set("view engine", "ejs");

// ======================================================
// DATABASE + SERVER
// ======================================================

const port = process.env.PORT || 8000;

connectDB()
  .then(() => {
    // Start schedulers only after MongoDB is connected
    const {
      startNotificationScheduler,
      runNotificationChecks,
    } = require("./services/notificationScheduler");

    startNotificationScheduler();
    runNotificationChecks();

    app.listen(port, "0.0.0.0", () => {
      console.log(
        `Server is running in ${
          process.env.NODE_ENV || "development"
        } mode on port ${port}`
      );

      console.log(
        `Server URL: http://localhost:${port}`
      );

      console.log(
        "Allowed Frontend URLs:",
        FRONTEND_URLS
      );
    });
  })
  .catch((err) => {
    console.error(
      "Could not connect to MongoDB. Server not started."
    );

    console.error(`Reason type: ${err.name || "unknown error"}`);

    console.error(
      "If you use MongoDB Atlas, whitelist your server IP in Atlas > Network Access."
    );

    process.exit(1);
  });

// ======================================================
// ROUTES
// ======================================================

// Authentication
app.use(
  "/auth/login",
  authLimiter
);

app.use(
  "/auth/forgetpassword",
  authLimiter
);

app.use(
  "/auth/send-verification",
  authLimiter
);

app.use("/auth/register", registerLimiter);
app.use("/auth/verify-email", verifyEmailLimiter);
app.use("/auth/reset-password", resetLimiter);

app.use(
  "/auth",
  require("./routes/auth")
);

// ======================================================
// SUBSCRIPTIONS
// ======================================================

app.use(
  "/subscription",
  ...verified,
  require("./routes/subscriptions")
);

// ======================================================
// BILLS
// ======================================================

app.use(
  "/bills",
  uploadLimiter,
  ...verified,
  require("./routes/bills")
);

// ======================================================
// EXPENSES
// ======================================================

app.use(
  "/expenses",
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  }
);

app.use(
  "/expenses",
  ...verified,
  expensesRoutes
);

// ======================================================
// BUDGETS
// ======================================================

app.use(
  "/budgets",
  ...verified,
  require("./routes/budget")
);

// ======================================================
// FAMILY
// ======================================================

app.use(
  "/family",
  ...verified,
  require("./routes/family")
);

// ======================================================
// INSTALLMENTS
// ======================================================

app.use(
  "/installments",
  ...verified,
  require("./routes/installments")
);

// ======================================================
// GOALS
// ======================================================

app.use(
  "/goal",
  ...verified,
  require("./routes/goal")
);

// ======================================================
// DASHBOARD
// ======================================================

app.use(
  "/dashboard",
  ...verified,
  require("./routes/dashboard")
);

// ======================================================
// PLANS
// ======================================================

app.use(
  "/plans",
  planRoutes
);

// ======================================================
// USER PLAN
// ======================================================

app.use(
  "/user-plan",
  ...verified,
  userPlanRoutes
);

// ======================================================
// USERS
// ======================================================

const userRoutes = require("./routes/userRoutes");

app.use(
  "/users/profile/avatar",
  uploadLimiter
);

app.use(
  "/users",
  ...verified,
  userRoutes
);

// ======================================================
// PAYMENTS
// ======================================================

const paymentRoutes = require("./routes/payment");

// Paymob server-to-server callback: authenticated by HMAC, not a JWT,
// so it must be mounted before the verified-user gate below.
app.post(
  "/payments/webhook",
  require("./controllers/paymentController").paymobWebhook
);

app.use(
  "/payments",
  ...verified,
  paymentRoutes
);

// ======================================================
// AI
// ======================================================

const aiRoutes = require("./routes/aiRoutes");

app.use(
  "/ai",
  aiLimiter,
  ...verified,
  aiRoutes
);

// ======================================================
// NOTIFICATIONS
// ======================================================

const notificationRoutes = require("./routes/notification");

app.use(
  "/notifications",
  ...verified,
  notificationRoutes
);

// ======================================================
// NOTIFICATION SETTINGS
// ======================================================

const notificationSettingsRoutes = require(
  "./routes/notificationSettingsRoutes"
);

app.use(
  "/notification-settings",
  ...verified,
  notificationSettingsRoutes
);

// ======================================================
// WEB PUSH
// ======================================================

const pushRoutes = require("./routes/push");

app.use(
  "/push",
  ...verified,
  pushRoutes
);

// ======================================================
// BACKUP
// ======================================================

const backupRoutes = require("./routes/backup");

app.use(
  "/backup",
  ...verified,
  backupRoutes
);

// ======================================================
// SETTINGS
// ======================================================

const settingsRoutes = require(
  "./routes/settingsRoutes"
);

app.use(
  "/settings",
  ...verified,
  settingsRoutes
);

// ======================================================
// ADMIN
// ======================================================

app.use(
  "/admin",
  ...verified,
  adminRoutes
);

// ======================================================
// ERROR HANDLING
// ======================================================

app.use(notFound);

app.use(errorHandler);
