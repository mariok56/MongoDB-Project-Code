const AppError = require("../utils/appError");

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return next(new AppError("Unauthorized", 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Forbidden — required role: ${allowedRoles.join(" or ")}`,
          403,
        ),
      );
    }
    next();
  };
}

/** Admin may access any user id; others only their own (`req.params[param]`). */
function requireAdminOrSelf(param = "id") {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return next(new AppError("Unauthorized", 401));
    }
    if (req.user.role === "admin") {
      return next();
    }
    const targetId = Number(req.params[param]);
    if (!Number.isInteger(targetId) || targetId < 1) {
      return next(new AppError("Invalid user id", 400));
    }
    if (Number(req.user.id) !== targetId) {
      return next(
        new AppError("Forbidden — you may only access your own user record", 403),
      );
    }
    next();
  };
}

module.exports = { requireRole, requireAdminOrSelf };
