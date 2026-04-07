const AppError = require("../utils/appError");

function validate(requiredFields = []) {
  return (req, res, next) => {
    const body = req.body;

    const missingFields = [];

    for (const field of requiredFields) {
      if (
        body[field] === undefined ||
        body[field] === null ||
        body[field] === ""
      ) {
        missingFields.push(field);
      }
    }

    if (missingFields.length > 0) {
      return next(
        new AppError(
          `Missing required fields: ${missingFields.join(", ")}`,
          400,
        ),
      );
    }

    next();
  };
}

module.exports = validate;
