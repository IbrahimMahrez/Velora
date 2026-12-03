// Blocks unverified accounts from protected APIs.
// Must run after verifytoken (needs req.user).
const User = require("../models/User");

const GRANDFATHER_BEFORE = new Date("2026-09-14T00:00:00Z");

const requireVerified = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (req.user.isVerified) return next();

    // Same grandfathering rule as login: accounts created before
    // email verification launched count as verified.
    if (req.user.createdAt && new Date(req.user.createdAt) < GRANDFATHER_BEFORE) {
      await User.updateOne({ _id: req.user._id }, { isVerified: true });
      return next();
    }

    return res.status(403).json({
      success: false,
      code: "EMAIL_NOT_VERIFIED",
      message: "Please verify your email first",
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = requireVerified;
