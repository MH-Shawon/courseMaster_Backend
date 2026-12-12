const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const QuizSubmission = require("../models/QuizSubmission");
const { AppError } = require("../utils/errors");

const submitQuiz = async (studentId, payload) => {
  const { courseId, lessonId, answers } = payload;
  // answers = [selectedIndex, selectedIndex, ...]
  if (!Array.isArray(answers)) {
    throw new AppError(400, "answers must be an array of selected option indexes");
  }

  const enrolled = await Enrollment.findOne({ student: studentId, course: courseId });
  if (!enrolled) throw new AppError(403, "You are not enrolled in this course");

  const course = await Course.findById(courseId);
  if (!course) throw new AppError(404, "Course not found");

  // find lesson quiz
  let quiz = null;
  for (const mod of course.syllabus) {
    const lesson = mod.lessons.id(lessonId);
    if (lesson) {
      quiz = lesson.quiz || [];
      break;
    }
  }
  if (!quiz) throw new AppError(404, "Lesson not found");
  if (quiz.length === 0) throw new AppError(400, "No quiz in this lesson");

  const results = quiz.map((q, i) => ({
    question: q.question,
    correctIndex: q.correctIndex,
    userAnswer: answers[i],
    isCorrect: answers[i] === q.correctIndex,
  }));
  let score = 0;
  results.forEach((r) => {
    if (r.isCorrect) score++;
  });

  const total = quiz.length;
  const percent = Math.round((score / total) * 100);

  const existing = await QuizSubmission.findOne({
    student: studentId,
    course: courseId,
    lessonId,
  });
  if (existing && JSON.stringify(existing.answers) === JSON.stringify(answers)) {
    throw new AppError(409, "You have already submitted these answers");
  }
  if (existing) await QuizSubmission.deleteOne({ _id: existing._id });

  // Save quiz submission to database
  const submission = await QuizSubmission.create({
    student: studentId,
    course: courseId,
    lessonId,
    answers,
    score,
    total,
    percent,
  });

  // Verify it was saved
  if (!submission || !submission._id) {
    throw new AppError(500, "Failed to save quiz submission");
  }

  return {
    _id: submission._id,
    total,
    score,
    percent,
    results,
    createdAt: submission.createdAt,
  };
};

const getMyQuizSubmissions = async (studentId, courseId = null) => {
  const filter = { student: studentId };
  if (courseId) filter.course = courseId;

  const submissions = await QuizSubmission.find(filter)
    .populate("course", "title")
    .sort({ createdAt: -1 });

  for (const sub of submissions) {
    const course = await Course.findById(sub.course?._id || sub.course);
    if (!course) continue;
    let quiz = null;
    for (const mod of course.syllabus) {
      const lesson = mod.lessons.id(sub.lessonId);
      if (lesson) {
        quiz = lesson.quiz || [];
        break;
      }
    }
    if (!quiz) continue;
    sub._doc.results = quiz.map((q, i) => ({
      question: q.question,
      correctIndex: q.correctIndex,
      userAnswer: sub.answers[i],
      isCorrect: sub.answers[i] === q.correctIndex,
    }));
  }
  return submissions;
};

// Get quiz statistics for a course
const getQuizStats = async (studentId, courseId) => {
  const submissions = await QuizSubmission.find({
    student: studentId,
    course: courseId,
  }).sort({ createdAt: -1 }); // Get most recent first

  if (submissions.length === 0) {
    return {
      average: 0,
      totalQuizzes: 0,
      submissions: [],
    };
  }

  // Group by lessonId and get only the most recent submission per lesson
  const latestSubmissions = {};
  submissions.forEach((sub) => {
    const lessonIdStr = String(sub.lessonId);
    if (!latestSubmissions[lessonIdStr] ||
      new Date(sub.createdAt) > new Date(latestSubmissions[lessonIdStr].createdAt)) {
      latestSubmissions[lessonIdStr] = sub;
    }
  });

  const uniqueSubmissions = Object.values(latestSubmissions);
  const totalPercent = uniqueSubmissions.reduce((sum, s) => sum + s.percent, 0);
  const average = Math.round(totalPercent / uniqueSubmissions.length);

  return {
    average,
    totalQuizzes: uniqueSubmissions.length,
    submissions: uniqueSubmissions.map((s) => ({
      _id: s._id,
      lessonId: s.lessonId,
      score: s.score,
      total: s.total,
      percent: s.percent,
      submittedAt: s.createdAt,
    })),
  };
};

module.exports = { submitQuiz, getMyQuizSubmissions, getQuizStats };
