const express = require("express");
const productsService = require("../services/products.service");
const purchasesService = require("../services/purchases.service");
const AppError = require("../utils/appError");
const validate = require("../middlewares/validate.middleware");
const authMiddleware = require("../middlewares/auth.middleware");
const { requireRole } = require("../middlewares/requireRole.middleware");

const router = express.Router();
router.use(authMiddleware);

async function listProducts(req, res, next) {
  try {
    const sellerId = req.query.sellerId;
    const name = req.query.name;
    const data = await productsService.listProducts({ sellerId, name });
    res.status(200).json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}

async function getProduct(req, res, next) {
  try {
    const productId = req.params.id;
    const product = await productsService.getProductById(productId);
    if (!product) {
      return next(new AppError("Product not found", 404));
    }
    res.status(200).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const sellerId = req.user.id;
    const { name, description, quantity } = req.body;
    const price = Number(req.body.price);

    if (
      quantity !== undefined &&
      (!Number.isInteger(quantity) || quantity < 0)
    ) {
      return next(new AppError("Quantity must be a non-negative integer", 400));
    }
    if (!Number.isFinite(price) || price <= 0) {
      return next(new AppError("Price must be a positive number", 400));
    }

    const product = await productsService.createProduct(sellerId, {
      name,
      description,
      price,
      quantity: quantity ?? 0,
    });

    res.status(201).json({
      success: true,
      message: "Product created",
      data: product,
    });
  } catch (err) {
    next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const productId = req.params.id;
    const sellerId = req.user.id;
    const { name, description, quantity } = req.body;
    const price = Number(req.body.price);

    if (!Number.isInteger(quantity) || quantity < 0) {
      return next(new AppError("Quantity must be a non-negative integer", 400));
    }
    if (!Number.isFinite(price) || price <= 0) {
      return next(new AppError("Price must be a positive number", 400));
    }

    const product = await productsService.updateProduct(productId, sellerId, {
      name,
      description,
      price,
      quantity,
    });
    if (!product) {
      return next(new AppError("Product not found", 404));
    }
    res.status(200).json({
      success: true,
      message: "Product updated",
      data: product,
    });
  } catch (err) {
    next(err);
  }
}

async function patchProduct(req, res, next) {
  try {
    const productId = req.params.id;
    const sellerId = req.user.id;
    const { name, description, price, quantity } = req.body;

    if (
      quantity !== undefined &&
      (!Number.isInteger(quantity) || quantity < 0)
    ) {
      return next(new AppError("Quantity must be a non-negative integer", 400));
    }
    let coercedPrice;
    if (price !== undefined) {
      coercedPrice = Number(price);
      if (!Number.isFinite(coercedPrice) || coercedPrice <= 0) {
        return next(new AppError("Price must be a positive number", 400));
      }
    }

    const product = await productsService.patchProduct(productId, sellerId, {
      name,
      description,
      price: coercedPrice,
      quantity,
    });
    if (!product) {
      return next(new AppError("Product not found", 404));
    }
    res.status(200).json({
      success: true,
      message: "Product updated",
      data: product,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const productId = req.params.id;
    const sellerId = req.user.id;
    const deleted = await productsService.deleteProduct(productId, sellerId);
    if (!deleted) {
      return next(new AppError("Product not found", 404));
    }
    res.status(200).json({
      success: true,
      message: "Product deleted",
      data: deleted,
    });
  } catch (err) {
    next(err);
  }
}

async function purchaseProduct(req, res, next) {
  try {
    const productId = req.params.id;
    const quantity = parseInt(req.body.quantity, 10);
    const buyerId = req.user.id;

    if (!Number.isInteger(quantity) || quantity < 1) {
      return next(new AppError("Quantity must be a positive integer", 400));
    }

    const result = await purchasesService.purchaseProduct(
      buyerId,
      productId,
      quantity,
    );

    res.status(200).json({
      success: true,
      message: "Purchase completed",
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function restockProduct(req, res, next) {
  try {
    const productId = req.params.id;
    const sellerId = req.user.id;
    const addQty = parseInt(req.body.quantity, 10);

    if (!Number.isInteger(addQty) || addQty < 1) {
      return next(
        new AppError("Quantity must be a positive integer (units to add)", 400),
      );
    }

    const product = await productsService.restockProduct(
      productId,
      sellerId,
      addQty,
    );
    if (!product) {
      return next(new AppError("Product not found", 404));
    }

    res.status(200).json({
      success: true,
      message: "Product restocked",
      data: product,
    });
  } catch (err) {
    next(err);
  }
}

router.get("/", requireRole("seller"), listProducts);
router.get("/:id", requireRole("seller"), getProduct);
router.post(
  "/",
  requireRole("seller"),
  validate(["name", "price"]),
  createProduct,
);
router.put(
  "/:id",
  requireRole("seller"),
  validate(["name", "price", "quantity"]),
  updateProduct,
);
router.patch("/:id", requireRole("seller"), patchProduct);
router.delete("/:id", requireRole("seller"), deleteProduct);
router.post(
  "/:id/restock",
  requireRole("seller"),
  validate(["quantity"]),
  restockProduct,
);
router.post(
  "/:id/purchase",
  requireRole("buyer"),
  validate(["quantity"]),
  purchaseProduct,
);

module.exports = router;
