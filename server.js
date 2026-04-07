require("dotenv").config();

const initDatabase = require("./db/init");

async function start() {
  await initDatabase();

  const app = require("./app");
  const PORT = Number(process.env.PORT) || 3003;

  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
