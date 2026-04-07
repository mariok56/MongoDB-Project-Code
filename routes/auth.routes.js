const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const { User } = require("../db/models");
const AppError = require("../utils/appError");
const getJwtSecret = require("../utils/jwtSecret");

const router = express.Router();

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new AppError("Email and password are required", 400));
    }

    const user = await User.findOne({
      email: { $regex: `^${email}$`, $options: "i" },
    });

    if (!user || !user.password_hash) {
      return next(new AppError("Invalid credentials", 401));
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return next(new AppError("Invalid credentials", 401));
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      getJwtSecret(),
      { expiresIn: "1h" },
    );

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
