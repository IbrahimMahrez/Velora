
const jwt=require("jsonwebtoken")
const dotenv = require('dotenv');
const user=require("../models/User")


function generateToken(user) {
    return jwt.sign(
        {
            _id: user._id,
            isAdmin: user.isAdmin,
            ver: user.tokenVersion || 0,
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "1h"
        }
    );
}



module.exports=generateToken
