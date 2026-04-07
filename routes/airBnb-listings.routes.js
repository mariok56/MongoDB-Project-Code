const express = require("express");
const authMiddleware = require("../middlewares/auth.middleware");
const airBnbService = require("../services/airBnb-listings.service");

const router = express.Router();
router.use(authMiddleware);

// Define controller functions for AirBnB listings

// Define routes for AirBnB listings

module.exports = router;
