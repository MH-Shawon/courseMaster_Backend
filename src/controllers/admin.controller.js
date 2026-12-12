// controller for admin-related operations

const adminService = require("../services/admin.service");
const { sendError } = require("../utils/errors");

const createCourse = async (req, res) => {
  try {
    const course = await adminService.createCourse(req.body);
    res.status(201).json(course);
  } catch (err) {
    sendError(res, err);
  }
};

const getCourse = async (req, res) => {
  try {
    const course = await adminService.getCourseById(req.params.id);
    res.json(course);
  } catch (err) {
    sendError(res, err);
  }
};

const updateCourse = async (req, res) => {
  try {
    const course = await adminService.updateCourse(req.params.id, req.body);
    res.json(course);
  } catch (err) {
    sendError(res, err);
  }
};

const deleteCourse = async (req, res) => {
  try {
    const data = await adminService.deleteCourse(req.params.id);
    res.json(data);
  } catch (err) {
    sendError(res, err);
  }
};

// ✅ NEW: enrollments list
const getEnrollments = async (req, res) => {
  try {
    const data = await adminService.getEnrollments(req.query);
    res.json(data);
  } catch (err) {
    sendError(res, err);
  }
};

// ✅ NEW: assignments list
const getAssignments = async (req, res) => {
  try {
    const data = await adminService.getAssignments(req.query);
    res.json(data);
  } catch (err) {
    sendError(res, err);
  }
};

// review an assignment submission
const reviewAssignment = async (req, res) => {
  try {
    const id = req.params.id;
    const data = await adminService.reviewAssignment(id, req.body, req.user.id);
    res.json(data);
  } catch (err) {
    sendError(res, err);
  }
};

// get analytics data
const getAnalytics = async (req, res) => {
  try {
    const data = await adminService.getAnalytics();
    res.json(data);
  } catch (err) {
    sendError(res, err);
  }
};

module.exports = {
  createCourse,
  getCourse,
  updateCourse,
  deleteCourse,
  getEnrollments,
  getAssignments,
  reviewAssignment,
  getAnalytics,
};
