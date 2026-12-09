// controller for course-related routes

const courseService = require("../services/course.service");
const { sendError } = require("../utils/errors");
const connectDB = require("../config/db");

const getCourses = async (req, res) => {
  try {
    // Ensure DB connection before processing request (for serverless)
    await connectDB();
    const data = await courseService.getCourses(req.query);
    res.json(data);
  } catch (err) {
    sendError(res, err);
  }
};

const getCourseById = async (req, res) => {
  try {
    const course = await courseService.getCourseById(req.params.id);
    res.json(course);
  } catch (err) {
    sendError(res, err);
  }
};

module.exports = { getCourses, getCourseById };
