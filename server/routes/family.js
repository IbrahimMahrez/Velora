const express = require("express");
const rateLimit = require("express-rate-limit");
const router = express.Router();

const {
  getMyFamily,
  createFamily,
  joinFamily,
  leaveFamily,
  removeMember,
  deleteFamily,
  setFamilyBudget,
} = require("../controllers/familyController");

const { verifytoken } = require("../middlewares/verifyToken");

const joinLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => String(req.user?._id || req.ip),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many invite attempts. Try again later." },
});

router.get("/", verifytoken, getMyFamily);
router.post("/", verifytoken, createFamily);
router.post("/join", verifytoken, joinLimiter, joinFamily);
router.post("/leave", verifytoken, leaveFamily);
router.post("/remove", verifytoken, removeMember);
router.delete("/", verifytoken, deleteFamily);
router.put("/budget", verifytoken, setFamilyBudget);

module.exports = router;
