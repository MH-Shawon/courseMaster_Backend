const router = require("express").Router();
const quizController = require("../controllers/quiz.controller");
const authMiddleware = require("../middlewares/authMiddleware");
const validate = require("../middlewares/validate");
const { submitQuizSchema } = require("../validators/submission.validation");

router.post("/submit", authMiddleware, validate(submitQuizSchema), quizController.submitQuiz);
router.get("/my", authMiddleware, quizController.myQuizSubmissions);
router.get("/stats", authMiddleware, quizController.getQuizStats);

module.exports = router;
