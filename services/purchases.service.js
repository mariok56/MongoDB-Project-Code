const { User, Wallet, Product, Purchase } = require("../db/models");
const AppError = require("../utils/appError");

/**
 * Debits buyer wallet, credits seller wallet, decreases stock — single DB transaction.
 */
async function purchaseProduct(buyerId, productId, quantity) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new AppError("Quantity must be a positive integer", 400);
  }

  const session = await User.startSession();
  session.startTransaction();

  try {
    // Get buyer with lock
    const buyer = await User.findById(buyerId).session(session);
    if (!buyer) {
      throw new AppError("Buyer not found", 404);
    }
    if (buyer.role !== "buyer") {
      throw new AppError("Only buyers can purchase products", 403);
    }

    // Get buyer wallet
    const buyerWallet = await Wallet.findOne({ user_id: buyerId }).session(
      session,
    );
    if (!buyerWallet) {
      throw new AppError("Buyer has no wallet", 400);
    }
    const buyerBalance = buyerWallet.balance;

    // Get product
    const product = await Product.findById(productId).session(session);
    if (!product) {
      throw new AppError("Product not found", 404);
    }
    if (product.seller_id.toString() === buyerId.toString()) {
      throw new AppError("You cannot buy your own product", 400);
    }
    if (product.quantity < quantity) {
      throw new AppError("Not enough stock available", 400);
    }

    const unitPrice = product.price;
    const total = unitPrice * quantity;
    if (buyerBalance < total) {
      throw new AppError("Insufficient wallet balance", 400);
    }

    // Get seller wallet
    const sellerWallet = await Wallet.findOne({
      user_id: product.seller_id,
    }).session(session);
    if (!sellerWallet) {
      throw new AppError("Seller wallet missing — cannot complete sale", 500);
    }

    // Debit buyer wallet
    await Wallet.findOneAndUpdate(
      { user_id: buyerId },
      {
        $inc: { balance: -total },
        updated_at: new Date(),
      },
      { session, new: true },
    );

    // Credit seller wallet
    await Wallet.findOneAndUpdate(
      { user_id: product.seller_id },
      {
        $inc: { balance: total },
        updated_at: new Date(),
      },
      { session, new: true },
    );

    // Update product quantity
    const updatedProduct = await Product.findByIdAndUpdate(
      productId,
      {
        $inc: { quantity: -quantity },
        updated_at: new Date(),
      },
      { session, new: true },
    );

    if (!updatedProduct || updatedProduct.quantity < 0) {
      throw new AppError("Not enough stock available", 400);
    }

    // Create purchase record
    const purchase = await Purchase.create(
      [
        {
          buyer_id: buyerId,
          seller_id: product.seller_id,
          product_id: productId,
          quantity,
          unit_price: unitPrice,
          total_price: total,
        },
      ],
      { session },
    );

    // Get updated buyer wallet balance
    const updatedBuyerWallet = await Wallet.findOne({
      user_id: buyerId,
    }).session(session);

    await session.commitTransaction();

    return {
      purchase: {
        id: purchase[0]._id,
        buyer_id: purchase[0].buyer_id,
        seller_id: purchase[0].seller_id,
        product_id: purchase[0].product_id,
        quantity: purchase[0].quantity,
        unit_price: purchase[0].unit_price,
        total_price: purchase[0].total_price,
        created_at: purchase[0].created_at,
      },
      product: {
        id: product._id,
        name: product.name,
        quantity_remaining: updatedProduct.quantity,
      },
      buyer_wallet_balance: updatedBuyerWallet.balance,
    };
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
}

module.exports = { purchaseProduct };
