const router = require("express").Router();
const userController = require("../controllers/user.controller");
const authMiddleware = require("../middlewares/authMiddleware");
const adminMiddleware = require("../middlewares/adminMiddleware");
const validate = require("../middlewares/validate");
const { updateUserRoleSchema } = require("../validators/enrollment.validation");

// admin only
router.get("/", authMiddleware, adminMiddleware, userController.getAllUsers);
router.delete("/:id", authMiddleware, adminMiddleware, userController.deleteUser);
router.patch("/:id/role", authMiddleware, adminMiddleware, validate(updateUserRoleSchema), userController.updateUserRole);
router.patch("/:id/ban", authMiddleware, adminMiddleware, userController.toggleBanUser);

module.exports = router;
