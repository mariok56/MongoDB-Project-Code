const jwt = require("jsonwebtoken");
const AppError = require("../utils/appError");
const getJwtSecret = require("../utils/jwtSecret");

function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(new AppError("Unauthorized - No token provided", 401));
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, getJwtSecret());
    console.log("Decoded Token: ", decoded);
    req.user = decoded;

    next();
  } catch (error) {
    return next(new AppError("Unauthorized - Invalid token", 401));
  }
}

module.exports = authMiddleware;
