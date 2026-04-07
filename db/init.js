const { connectDB } = require("./pool");
const { User, Wallet, Product } = require("./models");
const bcrypt = require("bcrypt");

async function initDatabase() {
  try {
    await connectDB();

    // Clear existing data (optional - comment out if you want to keep data)
    // await User.deleteMany({});
    // await Wallet.deleteMany({});
    // await Product.deleteMany({});

    // Seed users if they don't exist
    const seeds = [
      {
        name: "Jerome",
        email: "jerome@example.com",
        password: "123456",
        role: "admin",
      },
      {
        name: "Tony",
        email: "tony@example.com",
        password: "123456",
        role: "buyer",
      },
      {
        name: "Ali",
        email: "ali@example.com",
        password: "123456",
        role: "buyer",
      },
      {
        name: "Admin",
        email: "admin@example.com",
        password: "123456",
        role: "admin",
      },
    ];

    for (const u of seeds) {
      const existingUser = await User.findOne({ email: u.email });
      if (!existingUser) {
        const passwordHash = u.password
          ? await bcrypt.hash(u.password, 10)
          : null;
        const user = await User.create({
          name: u.name,
          email: u.email,
          password_hash: passwordHash,
          role: u.role,
        });

        // Create wallet for the user
        await Wallet.create({
          user_id: user._id,
          balance:
            u.email === "tony@example.com" || u.email === "ali@example.com"
              ? 10000
              : 0,
        });
      }
    }

    // Seed products if they don't exist
    const productCount = await Product.countDocuments();
    if (productCount === 0) {
      const seller = await User.findOne({ email: "jerome@example.com" });
      if (seller) {
        await Product.create([
          {
            seller_id: seller._id,
            name: "Laptop",
            description: "Portable dev machine",
            price: 1299.99,
            quantity: 8,
          },
          {
            seller_id: seller._id,
            name: "USB-C Hub",
            description: "7-in-1 adapter",
            price: 49.99,
            quantity: 50,
          },
        ]);
      }
    }

    console.log("Database initialization complete");
  } catch (err) {
    console.error("Database initialization error:", err);
    throw err;
  }
}

module.exports = initDatabase;
