// route definitions for admin-related endpoints

const router = require("express").Router();
const adminController = require("../controllers/admin.controller");
const authMiddleware = require("../middlewares/authMiddleware");
const adminMiddleware = require("../middlewares/adminMiddleware");
const validate = require("../middlewares/validate");
const { createCourseSchema, updateCourseSchema } = require("../validators/course.validation");
const { reviewAssignmentSchema } = require("../validators/submission.validation");

// course CRUD
router.post("/courses", authMiddleware, adminMiddleware, validate(createCourseSchema), adminController.createCourse);
router.get("/courses/:id", authMiddleware, adminMiddleware, adminController.getCourse);
router.patch("/courses/:id", authMiddleware, adminMiddleware, validate(updateCourseSchema), adminController.updateCourse);
router.delete("/courses/:id", authMiddleware, adminMiddleware, adminController.deleteCourse);

// lists
router.get("/enrollments", authMiddleware, adminMiddleware, adminController.getEnrollments);
router.get("/assignments", authMiddleware, adminMiddleware, adminController.getAssignments);
// review assignment submission
router.patch(
    "/assignments/:id/review",
    authMiddleware,
    adminMiddleware,
    validate(reviewAssignmentSchema),
    adminController.reviewAssignment
);
// analytics
router.get("/analytics", authMiddleware, adminMiddleware, adminController.getAnalytics);

module.exports = router;
