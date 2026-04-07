const bcrypt = require("bcrypt");
const { User, Wallet, Product, Purchase } = require("../db/models");
const AppError = require("../utils/appError");

function normalizeRole(role) {
  if (role === undefined || role === null || role === "") {
    return "buyer";
  }
  if (role === "seller" || role === "buyer" || role === "admin") {
    return role;
  }
  return null;
}

async function getAllUsers(filters = {}) {
  const { name, email } = filters;

  const query = {};
  if (name) {
    query.name = { $regex: name, $options: "i" };
  }
  if (email) {
    query.email = { $regex: email, $options: "i" };
  }

  const users = await User.find(query).sort({ _id: 1 });

  const result = [];
  for (const user of users) {
    const wallet = await Wallet.findOne({ user_id: user._id });
    result.push({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
      updated_at: user.updated_at,
      wallet_balance: wallet ? wallet.balance : 0,
    });
  }

  return result;
}

async function getUserById(userId) {
  try {
    const user = await User.findById(userId);
    if (!user) {
      return null;
    }

    const wallet = await Wallet.findOne({ user_id: user._id });

    return {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
      updated_at: user.updated_at,
      wallet_balance: wallet ? wallet.balance : 0,
    };
  } catch (err) {
    return null;
  }
}

async function emailExists(email, excludeUserId) {
  const user = await User.findOne({
    email: { $regex: `^${email}$`, $options: "i" },
    ...(excludeUserId && { _id: { $ne: excludeUserId } }),
  });
  return !!user;
}

async function createUser(payload) {
  const role = normalizeRole(payload.role);
  if (role === null) {
    throw new AppError("Role must be seller, buyer, or admin", 400);
  }

  const passwordHash = payload.password
    ? await bcrypt.hash(payload.password, 10)
    : null;

  const session = await User.startSession();
  session.startTransaction();

  try {
    const user = await User.create(
      [
        {
          name: payload.name,
          email: payload.email,
          password_hash: passwordHash,
          role,
        },
      ],
      { session },
    );

    const createdUser = user[0];

    await Wallet.create(
      [
        {
          user_id: createdUser._id,
          balance: 0,
        },
      ],
      { session },
    );

    await session.commitTransaction();
    return await getUserById(createdUser._id);
  } catch (e) {
    await session.abortTransaction();
    throw e;
  } finally {
    session.endSession();
  }
}

async function updateUser(userId, payload) {
  try {
    const existing = await User.findById(userId);
    if (!existing) {
      return null;
    }

    let role;
    if (
      payload.role !== undefined &&
      payload.role !== null &&
      payload.role !== ""
    ) {
      role = normalizeRole(payload.role);
      if (role === null) {
        throw new AppError("Role must be seller, buyer, or admin", 400);
      }
    } else {
      role = existing.role;
    }

    const updateData = {
      name: payload.name,
      email: payload.email,
      role,
      updated_at: new Date(),
    };

    if (payload.password) {
      updateData.password_hash = await bcrypt.hash(payload.password, 10);
    }

    await User.findByIdAndUpdate(userId, updateData);
    return await getUserById(userId);
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw err;
  }
}

async function patchUser(userId, payload) {
  try {
    const existing = await User.findById(userId);
    if (!existing) {
      return null;
    }

    const updateData = {};

    if (payload.name !== undefined) {
      updateData.name = payload.name;
    }
    if (payload.email !== undefined) {
      updateData.email = payload.email;
    }
    if (payload.password !== undefined && payload.password !== "") {
      updateData.password_hash = await bcrypt.hash(payload.password, 10);
    }
    if (payload.role !== undefined) {
      const role = normalizeRole(payload.role);
      if (role === null) {
        throw new AppError("Role must be seller, buyer, or admin", 400);
      }
      updateData.role = role;
    }

    if (Object.keys(updateData).length === 0) {
      return await getUserById(userId);
    }

    updateData.updated_at = new Date();
    await User.findByIdAndUpdate(userId, updateData);
    return await getUserById(userId);
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw err;
  }
}

async function deleteUser(userId) {
  try {
    const user = await User.findByIdAndDelete(userId);
    if (!user) {
      return null;
    }
    return {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
      updated_at: user.updated_at,
    };
  } catch (err) {
    return null;
  }
}

/** Seller profile: user row + all products they sell. */
async function getSellerWithProducts(userId) {
  try {
    const user = await getUserById(userId);
    if (!user) {
      return null;
    }
    if (user.role !== "seller") {
      return { invalidRole: true, user };
    }

    const products = await Product.find({ seller_id: userId }).sort({ _id: 1 });
    const seller = { ...user };
    delete seller.wallet_balance;

    return {
      user: seller,
      products: products.map((p) => ({
        id: p._id,
        seller_id: p.seller_id,
        name: p.name,
        description: p.description,
        price: p.price,
        quantity: p.quantity,
        created_at: p.created_at,
        updated_at: p.updated_at,
      })),
    };
  } catch (err) {
    return null;
  }
}

/** Buyer profile: user + wallet row + purchase history with product/seller labels. */
async function getBuyerWithWalletAndPurchases(userId) {
  try {
    const user = await User.findById(userId);
    if (!user) {
      return null;
    }
    if (user.role !== "buyer") {
      return {
        invalidRole: true,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          created_at: user.created_at,
          updated_at: user.updated_at,
        },
      };
    }

    const wallet = await Wallet.findOne({ user_id: userId });

    const purchases = await Purchase.find({ buyer_id: userId })
      .populate("product_id", "name")
      .populate("seller_id", "name email")
      .sort({ created_at: -1 });

    return {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        created_at: user.created_at,
        updated_at: user.updated_at,
      },
      wallet: wallet
        ? { balance: wallet.balance, updated_at: wallet.updated_at }
        : { balance: 0, updated_at: null },
      purchases: purchases.map((p) => ({
        id: p._id,
        product_id: p.product_id._id,
        seller_id: p.seller_id._id,
        quantity: p.quantity,
        unit_price: p.unit_price,
        total_price: p.total_price,
        created_at: p.created_at,
        product_name: p.product_id.name,
        seller_name: p.seller_id.name,
        seller_email: p.seller_id.email,
      })),
    };
  } catch (err) {
    return null;
  }
}

module.exports = {
  getAllUsers,
  getUserById,
  emailExists,
  createUser,
  updateUser,
  patchUser,
  deleteUser,
  getSellerWithProducts,
  getBuyerWithWalletAndPurchases,
};
