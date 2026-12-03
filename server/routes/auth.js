const express = require('express');
const Joi = require('joi');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { registerUser ,loginUser,logoutUser,getResetPasswordView,sendForgetpassLink,resetPassword,getForgetPasswordview,sendVerification,verifyEmail} = require('../controllers/auth_controlles');
const { verifytoken } = require('../middlewares/verifyToken');




router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/logout', verifytoken, logoutUser);
router.get("/forgetpassword", getForgetPasswordview);

router.post("/forgetpassword", sendForgetpassLink);

router.get(
    "/reset-password/:userId/:token",
    getResetPasswordView
);

router.post(
    "/reset-password/:userId/:token",
    resetPassword
);

router.post("/send-verification", verifytoken, sendVerification);

router.post("/verify-email", verifytoken, verifyEmail);











   module.exports = router;
