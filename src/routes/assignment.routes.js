const router = require("express").Router();
const assignmentController = require("../controllers/assignment.controller");
const authMiddleware = require("../middlewares/authMiddleware");
const validate = require("../middlewares/validate");
const { submitAssignmentSchema } = require("../validators/submission.validation");

router.post("/submit", authMiddleware, validate(submitAssignmentSchema), assignmentController.submitAssignment);
router.get("/my", authMiddleware, assignmentController.mySubmissions);
router.get("/stats", authMiddleware, assignmentController.getAssignmentStats);

module.exports = router;
