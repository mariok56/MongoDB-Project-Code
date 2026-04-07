const mongoose = require("mongoose");
require("dotenv").config();

async function connectDB() {
  const mongoURI =
    process.env.MONGODB_URI || "mongodb://localhost:27017/express-rest-session";

  try {
    await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("Connected to MongoDB");
  } catch (err) {
    console.error("Failed to connect to MongoDB:", err);
    throw err;
  }
}

module.exports = { connectDB, mongoose };
