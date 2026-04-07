// Import the Express framework
const express = require("express");
// Import user routes
const usersRoutes = require("./routes/users.routes");
// Import auth routes
const authRoutes = require("./routes/auth.routes");

const productsRoutes = require("./routes/products.routes");

const airBnbRoutes = require("./routes/airBnb-listings.routes");
// Import logger middleware
const loggerMiddleware = require("./middlewares/logger.middleware");
// Import middleware for handling 404 errors
const notFoundMiddleware = require("./middlewares/notFound.middleware");
// Import middleware for handling errors
const errorHandlerMiddleware = require("./middlewares/errorHandler.middleware");

// Create an Express application instance
const app = express();

// Enable parsing of JSON request bodies
app.use(express.json());
// Use logger middleware for logging requests
app.use(loggerMiddleware);

// Define a route for the root URL
app.get("/", (req, res) => {
  // Send a welcome message as JSON response
  res.json({
    success: true,
    message: "Welcome to the Express REST API session project",
  });
});

// Use user routes for /api/users endpoint
app.use("/api/users", usersRoutes);

// Use user routes for /api/auth endpoint
app.use("/api/auth", authRoutes);

app.use("/api/products", productsRoutes);

app.use("/api/airbnb", airBnbRoutes);

// Handle 404 errors for undefined routes
app.use(notFoundMiddleware);
// Handle other errors
app.use(errorHandlerMiddleware);

// Export the Express app instance
module.exports = app;
