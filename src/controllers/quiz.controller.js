const quizService = require("../services/quiz.service");
const { sendError } = require("../utils/errors");

const submitQuiz = async (req, res) => {
  try {
    const result = await quizService.submitQuiz(req.user.id, req.body);
    res.json(result);
  } catch (err) {
    sendError(res, err);
  }
};

const myQuizSubmissions = async (req, res) => {
  try {
    const { courseId } = req.query;
    const data = await quizService.getMyQuizSubmissions(req.user.id, courseId);
    res.json(data);
  } catch (err) {
    sendError(res, err);
  }
};

const getQuizStats = async (req, res) => {
  try {
    const { courseId } = req.query;
    if (!courseId) {
      return res.status(400).json({ message: "courseId is required" });
    }
    const data = await quizService.getQuizStats(req.user.id, courseId);
    res.json(data);
  } catch (err) {
    sendError(res, err);
  }
};

module.exports = { submitQuiz, myQuizSubmissions, getQuizStats };
