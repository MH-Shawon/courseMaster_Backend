const router = require("express").Router();
const enrollmentController = require("../controllers/enrollment.controller");
const authMiddleware = require("../middlewares/authMiddleware");
const validate = require("../middlewares/validate");
const { enrollCourseSchema, completeLessonSchema } = require("../validators/enrollment.validation");

router.post(
  "/:courseId",
  authMiddleware,
  validate(enrollCourseSchema),
  enrollmentController.enrollCourse
);

router.get(
  "/my",
  authMiddleware,
  enrollmentController.myEnrollments
);

router.patch(
  "/:enrollId/complete-lesson",
  authMiddleware,
  validate(completeLessonSchema),
  enrollmentController.completeLesson
);

module.exports = router;
