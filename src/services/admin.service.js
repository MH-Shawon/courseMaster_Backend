// service to handle admin-related operations

const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const AssignmentSubmission = require("../models/AssignmentSubmission");
const QuizSubmission = require("../models/QuizSubmission");
const User = require("../models/User");
const { AppError, parsePagination } = require("../utils/errors");

const createCourse = async (payload) => {
  const course = await Course.create(payload);
  return course;
};

// Full course for the admin edit screen, including quiz answers.
// The public course endpoints strip correctIndex so answers cannot
// leak to students, but the edit form needs the real values —
// without them no correct option is selected and saving fails
// validation. Admin-only route, so returning them here is safe.
const getCourseById = async (id) => {
  const course = await Course.findById(id);
  if (!course) throw new AppError(404, "Course not found");
  return course;
};

const updateCourse = async (id, payload) => {
  // If the incoming syllabus has quiz questions without correctIndex
  // (the public course response never includes quiz answers), keep
  // the answer already stored for that question instead of wiping it.
  if (Array.isArray(payload.syllabus)) {
    const existing = await Course.findById(id).lean();
    if (!existing) throw new AppError(404, "Course not found");
    const storedAnswers = {};
    (existing.syllabus || []).forEach((mod) => {
      (mod.lessons || []).forEach((lesson) => {
        (lesson.quiz || []).forEach((q) => {
          if (q._id) storedAnswers[String(q._id)] = q.correctIndex;
        });
      });
    });
    payload.syllabus.forEach((mod) => {
      (mod.lessons || []).forEach((lesson) => {
        (lesson.quiz || []).forEach((q) => {
          if (q.correctIndex === undefined && q._id && storedAnswers[String(q._id)] !== undefined) {
            q.correctIndex = storedAnswers[String(q._id)];
          }
        });
      });
    });
  }
  const course = await Course.findByIdAndUpdate(id, payload, { new: true, runValidators: true });
  if (!course) throw new AppError(404, "Course not found");
  return course;
};

const deleteCourse = async (id) => {
  const course = await Course.findByIdAndDelete(id);
  if (!course) throw new AppError(404, "Course not found");
  // Delete the records that only make sense with this course, so they
  // do not stay behind as orphans.
  await Enrollment.deleteMany({ course: id });
  await QuizSubmission.deleteMany({ course: id });
  await AssignmentSubmission.deleteMany({ course: id });
  return { message: "Course deleted" };
};

// get enrollments (with optional filters), paginated
const getEnrollments = async (query = {}) => {
  const { courseId, batchId } = query;

  const filter = {};
  if (courseId) filter.course = courseId;
  if (batchId) filter.batchId = batchId;

  const { page, limit, skip } = parsePagination(query);
  const [items, total] = await Promise.all([
    Enrollment.find(filter)
      .populate("student", "name email")
      .populate("course", "title instructorName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Enrollment.countDocuments(filter),
  ]);
  return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
};

// get all assignment submissions, paginated.
// The filter uses the schema field `course` (the query may pass it as
// courseId or course). Lesson titles are looked up with a projection
// that only selects lesson titles/prompts, so the full syllabus —
// including every quiz and its answers — is never loaded or returned.
const getAssignments = async (query = {}) => {
  const filter = {};
  if (query.courseId) filter.course = query.courseId;
  if (query.course) filter.course = query.course;
  if (query.status) filter.status = query.status;

  const { page, limit, skip } = parsePagination(query);
  const [submissions, total] = await Promise.all([
    AssignmentSubmission.find(filter)
      .populate("student", "name email")
      .populate("course", "title")
      .populate("reviewer", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AssignmentSubmission.countDocuments(filter),
  ]);

  // Lesson titles for just this page of submissions.
  const courseIds = [...new Set(submissions.map((s) => String(s.course?._id || s.course)))];
  const lessonTitles = {};
  if (courseIds.length > 0) {
    const courses = await Course.find({ _id: { $in: courseIds } })
      .select("syllabus.lessons.title syllabus.lessons.assignmentPrompt")
      .lean();
    courses.forEach((course) => {
      (course.syllabus || []).forEach((mod) => {
        (mod.lessons || []).forEach((lesson) => {
          lessonTitles[String(lesson._id)] = {
            title: lesson.title,
            assignmentPrompt: lesson.assignmentPrompt || "",
          };
        });
      });
    });
  }

  const items = submissions.map((sub) => {
    const submissionObj = sub.toObject();
    const lesson = lessonTitles[String(sub.lessonId)] || {};
    submissionObj.lessonTitle = lesson.title || "Lesson not found";
    submissionObj.assignmentPrompt = lesson.assignmentPrompt || "";
    return submissionObj;
  });

  return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
};

// review/update an assignment submission (admin)
const reviewAssignment = async (id, payload, adminId) => {
  const { reviewNotes, grade, status } = payload;

  const update = {};
  if (typeof status !== "undefined") update.status = status;
  if (typeof reviewNotes !== "undefined") update.reviewNotes = reviewNotes;
  if (typeof grade !== "undefined") update.grade = grade;
  if (adminId) update.reviewer = adminId;
  // reviewedAt is the moment of review, not updatedAt (which changes
  // on any later edit of the submission).
  if (status === "reviewed" || typeof grade !== "undefined" || typeof reviewNotes !== "undefined") {
    update.reviewedAt = new Date();
  }

  const submission = await AssignmentSubmission.findByIdAndUpdate(id, update, { new: true, runValidators: true })
    .populate("student", "name email")
    .populate("course", "title")
    .populate("reviewer", "name");

  if (!submission) throw new AppError(404, "Submission not found");

  return submission;
};

// Get analytics data for dashboard
const getAnalytics = async () => {
  // Get enrollments grouped by date (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  thirtyDaysAgo.setHours(0, 0, 0, 0);

  const enrollments = await Enrollment.find({
    createdAt: { $gte: thirtyDaysAgo }
  }).sort({ createdAt: 1 });

  // Group by date
  const enrollmentData = {};
  enrollments.forEach(enrollment => {
    const date = enrollment.createdAt.toISOString().split('T')[0];
    enrollmentData[date] = (enrollmentData[date] || 0) + 1;
  });

  // Convert to array format for chart (last 30 days)
  const chartData = [];
  for (let i = 29; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);
    const dateStr = date.toISOString().split('T')[0];

    // Format date for display (e.g., "Jan 15")
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const displayDate = `${monthNames[date.getMonth()]} ${date.getDate()}`;

    chartData.push({
      date: dateStr,
      displayDate: displayDate,
      enrollments: enrollmentData[dateStr] || 0
    });
  }

  // Get total stats. There is no instructor role in this app, so the
  // old "totalInstructors" number was really just the admin count and
  // is now honestly called totalAdmins.
  const totalEnrollments = await Enrollment.countDocuments();
  const totalCourses = await Course.countDocuments();
  const totalStudents = await User.countDocuments({ role: "student" });
  const totalAdmins = await User.countDocuments({ role: "admin" });

  // Get enrollments by course (top 5)
  const enrollmentsByCourse = await Enrollment.aggregate([
    {
      $group: {
        _id: "$course",
        count: { $sum: 1 }
      }
    },
    {
      $sort: { count: -1 }
    },
    {
      $limit: 5
    },
    {
      $lookup: {
        from: "courses",
        localField: "_id",
        foreignField: "_id",
        as: "courseInfo"
      }
    },
    {
      $unwind: "$courseInfo"
    },
    {
      $project: {
        courseName: "$courseInfo.title",
        enrollments: "$count"
      }
    }
  ]);

  return {
    chartData,
    enrollmentsByCourse,
    stats: {
      totalEnrollments,
      totalCourses,
      totalStudents,
      totalAdmins,
      enrollmentsLast30Days: enrollments.length
    }
  };
};

module.exports = {
  createCourse,
  getCourseById,
  updateCourse,
  deleteCourse,
  getEnrollments,
  getAssignments,
  reviewAssignment,
  getAnalytics,
};
