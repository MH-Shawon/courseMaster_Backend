const mongoose = require("mongoose");
const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");
const { AppError } = require("../utils/errors");

// Batch ID type: the frontend sends the batch *index* ("0", "1") as a
// string, while Enrollment.batchId is an ObjectId. Both are accepted
// here so neither side has to change: a numeric string resolves to the
// batch at that index in the course, a valid ObjectId is used as-is,
// and anything else is ignored (null) instead of crashing on a cast.
const resolveBatchId = (course, batchId) => {
  if (batchId === undefined || batchId === null || batchId === "") return null;
  if (/^\d+$/.test(String(batchId))) {
    const batch = course.batches[Number(batchId)];
    return batch ? batch._id : null;
  }
  if (mongoose.Types.ObjectId.isValid(batchId)) return batchId;
  return null;
};

const enrollCourse = async (studentId, courseId, batchId = null) => {
  const course = await Course.findById(courseId);
  if (!course) throw new AppError(404, "Course not found");

  // Throw only when an enrolment already exists.
  const existing = await Enrollment.findOne({
    student: studentId,
    course: courseId,
  });
  if (existing) {
    throw new AppError(409, "Already enrolled in this course");
  }

  const enrollment = await Enrollment.create({
    student: studentId,
    course: courseId,
    batchId: resolveBatchId(course, batchId),
    progress: { completedLessons: [], percent: 0 },
  });

  return enrollment;
};

const getMyEnrollments = async (studentId) => {
  return Enrollment.find({ student: studentId })
    .populate("course", "title instructorName price category tags")
    .sort({ createdAt: -1 });
};

const completeLesson = async (enrollId, lessonId, studentId) => {
  const enrollment = await Enrollment.findById(enrollId);
  if (!enrollment) throw new AppError(404, "Enrollment not found");

  // Only the owner of the enrolment may complete its lessons.
  if (String(enrollment.student) !== String(studentId)) {
    throw new AppError(403, "You can only complete lessons on your own enrolment");
  }

  const course = await Course.findById(enrollment.course);
  if (!course) throw new AppError(404, "Course not found");

  // The lesson must exist in this course's syllabus.
  const lessonExists = (course.syllabus || []).some((mod) =>
    (mod.lessons || []).some((lesson) => String(lesson._id) === String(lessonId))
  );
  if (!lessonExists) throw new AppError(404, "Lesson not found in this course");

  // avoid duplicates
  const alreadyDone = enrollment.progress.completedLessons
    .map(String)
    .includes(String(lessonId));

  if (!alreadyDone) {
    enrollment.progress.completedLessons.push(lessonId);
  }

  // calculate percent
  const totalLessons = (course.syllabus || []).reduce(
    (sum, mod) => sum + (mod.lessons || []).length,
    0
  );

  const completed = enrollment.progress.completedLessons.length;
  enrollment.progress.percent =
    totalLessons === 0 ? 0 : Math.round((completed / totalLessons) * 100);

  await enrollment.save();
  return enrollment;
};

module.exports = { enrollCourse, getMyEnrollments, completeLesson };
