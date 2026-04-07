// Define a custom error class that extends the built-in Error class
class AppError extends Error {
  // Constructor takes an error message and a status code
  constructor(message, statusCode) {
    // Call the parent Error constructor with the message
    super(message);
    // Set the HTTP status code for the error
    this.statusCode = statusCode;
  }
}

// Export the AppError class for use in other files
module.exports = AppError;
