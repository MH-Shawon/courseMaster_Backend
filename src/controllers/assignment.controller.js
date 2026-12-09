const assignmentService = require("../services/assignment.service");
const { sendError } = require("../utils/errors");

const submitAssignment = async (req, res) => {
  try {
    const data = await assignmentService.submitAssignment(req.user.id, req.body);
    res.status(201).json(data);
  } catch (err) {
    sendError(res, err);
  }
};

const mySubmissions = async (req, res) => {
  try {
    const { courseId } = req.query;
    const data = await assignmentService.getMySubmissions(req.user.id, courseId);
    res.json(data);
  } catch (err) {
    sendError(res, err);
  }
};

const getAssignmentStats = async (req, res) => {
  try {
    const { courseId } = req.query;
    if (!courseId) {
      return res.status(400).json({ message: "courseId is required" });
    }
    const data = await assignmentService.getAssignmentStats(req.user.id, courseId);
    res.json(data);
  } catch (err) {
    sendError(res, err);
  }
};

module.exports = { submitAssignment, mySubmissions, getAssignmentStats };
