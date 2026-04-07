const express = require("express");
const usersService = require("../services/users.service");
const AppError = require("../utils/appError");
const validate = require("../middlewares/validate.middleware");
const authMiddleware = require("../middlewares/auth.middleware");
const {
  requireRole,
  requireAdminOrSelf,
} = require("../middlewares/requireRole.middleware");

const router = express.Router();
router.use(authMiddleware);

const ROLES = new Set(["seller", "buyer", "admin"]);

function assertRoleValue(role, next) {
  if (role !== undefined && role !== null && role !== "" && !ROLES.has(role)) {
    next(new AppError("Role must be seller, buyer, or admin", 400));
    return false;
  }
  return true;
}

async function getAllUsers(req, res, next) {
  try {
    const { name, email } = req.query;
    const result = await usersService.getAllUsers({ name, email });

    res.status(200).json({
      success: true,
      count: result.length,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function getUserById(req, res, next) {
  try {
    const userId = req.params.id;

    const user = await usersService.getUserById(userId);
    if (!user) {
      return next(new AppError("User not found", 404));
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (err) {
    next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email) {
      return next(new AppError("Name and email are required", 400));
    }

    if (!assertRoleValue(role, next)) {
      return;
    }

    if (await usersService.emailExists(email)) {
      return next(new AppError("Email already exists", 400));
    }

    const newUser = await usersService.createUser({
      name,
      email,
      password,
      role,
    });

    res.status(201).json({
      success: true,
      message: "User created successfully",
      data: newUser,
    });
  } catch (err) {
    next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const userId = req.params.id;
    const { name, email, password, role } = req.body;

    if (!name || !email) {
      return next(new AppError("Name and email are required", 400));
    }

    if (!assertRoleValue(role, next)) {
      return;
    }

    const user = await usersService.getUserById(userId);

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    if (await usersService.emailExists(email, userId)) {
      return next(new AppError("Email already exists", 400));
    }

    const updatedUser = await usersService.updateUser(userId, {
      name,
      email,
      password,
      role,
    });

    res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: updatedUser,
    });
  } catch (err) {
    next(err);
  }
}

async function patchUser(req, res, next) {
  try {
    const userId = req.params.id;
    const { name, email, password, role } = req.body;

    if (!assertRoleValue(role, next)) {
      return;
    }

    const user = await usersService.getUserById(userId);

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    if (email && (await usersService.emailExists(email, userId))) {
      return next(new AppError("Email already exists", 400));
    }

    const updatedUser = await usersService.patchUser(userId, {
      name,
      email,
      password,
      role,
    });

    res.status(200).json({
      success: true,
      message: "User updated partially",
      data: updatedUser,
    });
  } catch (err) {
    next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const userId = req.params.id;
    const deletedUser = await usersService.deleteUser(userId);

    if (!deletedUser) {
      return next(new AppError("User not found", 404));
    }

    res.status(200).json({
      success: true,
      message: "User deleted successfully",
      data: deletedUser,
    });
  } catch (err) {
    next(err);
  }
}

async function getSellerInfo(req, res, next) {
  try {
    const userId = req.params.id;
    const result = await usersService.getSellerWithProducts(userId);

    if (!result) {
      return next(new AppError("User not found", 404));
    }
    if (result.invalidRole) {
      return next(new AppError("User is not a seller", 400));
    }

    res.status(200).json({
      success: true,
      data: {
        user: result.user,
        products: result.products,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getBuyerInfo(req, res, next) {
  try {
    const userId = req.params.id;
    const result = await usersService.getBuyerWithWalletAndPurchases(userId);

    if (!result) {
      return next(new AppError("User not found", 404));
    }
    if (result.invalidRole) {
      return next(new AppError("User is not a buyer", 400));
    }

    res.status(200).json({
      success: true,
      data: {
        user: result.user,
        wallet: result.wallet,
        purchases: result.purchases,
      },
    });
  } catch (err) {
    next(err);
  }
}

router.get("/", requireRole("admin"), getAllUsers);
router.get("/:id/seller-info", requireAdminOrSelf(), getSellerInfo);
router.get("/:id/buyer-info", requireAdminOrSelf(), getBuyerInfo);
router.get("/:id", requireAdminOrSelf(), getUserById);
router.post("/", requireRole("admin"), validate(["name", "email"]), createUser);
router.put(
  "/:id",
  requireRole("admin"),
  validate(["name", "email"]),
  updateUser,
);
router.patch("/:id", requireRole("admin"), patchUser);
router.delete("/:id", requireRole("admin"), deleteUser);

module.exports = router;
