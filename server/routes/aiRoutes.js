const express = require("express");

const {
    chatWithAI,
    getAIInsights,
    categorizeExpense,
    scanReceipt,
    scanReceiptBase64
} = require("../controllers/aiController");
const UserSettings = require("../models/UserSettings");

const {
    verifytoken
} = require("../middlewares/verifyToken");

const router =
    express.Router();

router.get("/consent", verifytoken, async (req, res, next) => {
    try {
        const settings = await UserSettings.findOne({ userId: req.user._id }).select("aiDataConsent").lean();
        return res.json({ aiDataConsent: settings?.aiDataConsent === true });
    } catch (error) {
        return next(error);
    }
});

router.put("/consent", verifytoken, async (req, res, next) => {
    try {
        if (typeof req.body?.enabled !== "boolean") {
            return res.status(400).json({ message: "enabled must be a boolean" });
        }
        const settings = await UserSettings.findOneAndUpdate(
            { userId: req.user._id },
            { $set: { aiDataConsent: req.body.enabled } },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        ).select("aiDataConsent");
        return res.json({ aiDataConsent: settings.aiDataConsent });
    } catch (error) {
        return next(error);
    }
});

router.use(verifytoken, async (req, res, next) => {
    try {
        const settings = await UserSettings.findOne({ userId: req.user._id }).select("aiDataConsent").lean();
        if (settings?.aiDataConsent !== true) {
            return res.status(403).json({
                code: "AI_CONSENT_REQUIRED",
                message: "Enable AI data sharing in your AI settings before using these features.",
            });
        }
        return next();
    } catch (error) {
        return next(error);
    }
});


// AI CHAT

router.post(
    "/chat",
    verifytoken,
    chatWithAI
);


// AI INSIGHTS

router.get(
    "/insights",
    verifytoken,
    getAIInsights
);


// EXPENSE AUTO-CATEGORIZATION

router.post(
    "/categorize",
    verifytoken,
    categorizeExpense
);


// RECEIPT SCANNING (base64 JSON variant — used by the mobile app)
router.post(
    "/scan-receipt-json",
    express.json({ limit: "8mb" }),
    verifytoken,
    scanReceiptBase64
);

// RECEIPT SCANNING (multipart image, never stored)

const multer = require("multer");

const scanUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
    },
    fileFilter: (req, file, cb) => {
        const ok = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ].includes(file.mimetype);

        if (ok) return cb(null, true);

        cb(new Error("Only JPG/PNG/WebP images are allowed"));
    },
});

router.post(
    "/scan-receipt",
    verifytoken,
    scanUpload.single("image"),
    scanReceipt
);


module.exports = router;
