const enrollmentService = require("../services/enrollment.service");
const { sendError } = require("../utils/errors");

const enrollCourse = async (req, res) => {
  try {
    const enrollment = await enrollmentService.enrollCourse(
      req.user.id,
      req.params.courseId,
      req.body.batchId
    );
    res.status(201).json(enrollment);
  } catch (err) {
    sendError(res, err);
  }
};

const myEnrollments = async (req, res) => {
  try {
    const data = await enrollmentService.getMyEnrollments(req.user.id);
    res.json(data);
  } catch (err) {
    sendError(res, err);
  }
};

const completeLesson = async (req, res) => {
  try {
    const data = await enrollmentService.completeLesson(
      req.params.enrollId,
      req.body.lessonId,
      req.user.id
    );
    res.json(data);
  } catch (err) {
    sendError(res, err);
  }
};

module.exports = { enrollCourse, myEnrollments, completeLesson };
