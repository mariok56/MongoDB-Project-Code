const { Product, User } = require("../db/models");

async function listProducts(filters = {}) {
  const { name, sellerId } = filters;

  const query = {};
  if (sellerId) {
    query.seller_id = sellerId;
  }
  if (name) {
    query.name = { $regex: name, $options: "i" };
  }

  const products = await Product.find(query)
    .populate("seller_id", "name")
    .sort({ _id: 1 });

  return products.map((p) => ({
    id: p._id,
    seller_id: p.seller_id._id,
    name: p.name,
    description: p.description,
    price: p.price,
    quantity: p.quantity,
    created_at: p.created_at,
    updated_at: p.updated_at,
    seller_name: p.seller_id.name,
  }));
}

async function getProductById(productId) {
  try {
    const product = await Product.findById(productId).populate(
      "seller_id",
      "name",
    );
    if (!product) {
      return null;
    }
    return {
      id: product._id,
      seller_id: product.seller_id._id,
      name: product.name,
      description: product.description,
      price: product.price,
      quantity: product.quantity,
      created_at: product.created_at,
      updated_at: product.updated_at,
      seller_name: product.seller_id.name,
    };
  } catch (err) {
    return null;
  }
}

async function createProduct(sellerId, payload) {
  const { name, description, price, quantity } = payload;
  const product = await Product.create({
    seller_id: sellerId,
    name,
    description: description ?? null,
    price,
    quantity,
  });

  return {
    id: product._id,
    seller_id: product.seller_id,
    name: product.name,
    description: product.description,
    price: product.price,
    quantity: product.quantity,
    created_at: product.created_at,
    updated_at: product.updated_at,
  };
}

async function updateProduct(productId, sellerId, payload) {
  const existing = await Product.findOne({
    _id: productId,
    seller_id: sellerId,
  });
  if (!existing) {
    return null;
  }

  const { name, description, price, quantity } = payload;
  const updated = await Product.findByIdAndUpdate(
    productId,
    {
      name,
      description: description ?? null,
      price,
      quantity,
      updated_at: new Date(),
    },
    { new: true },
  );

  return {
    id: updated._id,
    seller_id: updated.seller_id,
    name: updated.name,
    description: updated.description,
    price: updated.price,
    quantity: updated.quantity,
    created_at: updated.created_at,
    updated_at: updated.updated_at,
  };
}

async function patchProduct(productId, sellerId, payload) {
  const existing = await Product.findOne({
    _id: productId,
    seller_id: sellerId,
  });
  if (!existing) {
    return null;
  }

  const updateData = {};

  if (payload.name !== undefined) {
    updateData.name = payload.name;
  }
  if (payload.description !== undefined) {
    updateData.description = payload.description;
  }
  if (payload.price !== undefined) {
    updateData.price = payload.price;
  }
  if (payload.quantity !== undefined) {
    updateData.quantity = payload.quantity;
  }

  if (Object.keys(updateData).length === 0) {
    return getProductById(productId);
  }

  updateData.updated_at = new Date();
  const updated = await Product.findByIdAndUpdate(productId, updateData, {
    new: true,
  });

  return {
    id: updated._id,
    seller_id: updated.seller_id,
    name: updated.name,
    description: updated.description,
    price: updated.price,
    quantity: updated.quantity,
    created_at: updated.created_at,
    updated_at: updated.updated_at,
  };
}

async function deleteProduct(productId, sellerId) {
  const product = await Product.findOneAndDelete({
    _id: productId,
    seller_id: sellerId,
  });

  if (!product) {
    return null;
  }

  return {
    id: product._id,
    seller_id: product.seller_id,
    name: product.name,
    description: product.description,
    price: product.price,
    quantity: product.quantity,
    created_at: product.created_at,
    updated_at: product.updated_at,
  };
}

/** Add units to inventory (seller-owned product only). */
async function restockProduct(productId, sellerId, addQuantity) {
  const product = await Product.findOneAndUpdate(
    { _id: productId, seller_id: sellerId },
    {
      $inc: { quantity: addQuantity },
      updated_at: new Date(),
    },
    { new: true },
  );

  if (!product) {
    return null;
  }

  return {
    id: product._id,
    seller_id: product.seller_id,
    name: product.name,
    description: product.description,
    price: product.price,
    quantity: product.quantity,
    created_at: product.created_at,
    updated_at: product.updated_at,
  };
}

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  patchProduct,
  deleteProduct,
  restockProduct,
};
