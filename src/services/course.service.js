// service to handle course-related operations

const Course = require("../models/Course");
const { AppError } = require("../utils/errors");

// Escape regex metacharacters so a search term like "[" is treated as
// plain text instead of crashing the query with a regex error.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Public course responses must never include quiz answers: strip
// correctIndex from every quiz question before returning a course.
const stripQuizAnswers = (course) => {
  const obj = course.toObject ? course.toObject() : course;
  (obj.syllabus || []).forEach((mod) => {
    (mod.lessons || []).forEach((lesson) => {
      (lesson.quiz || []).forEach((q) => {
        delete q.correctIndex;
      });
    });
  });
  return obj;
};

const getCourses = async (query) => {
  const {
    page = 1,
    limit = 8,
    search = "",
    sort = "",
    category,
    tags,
  } = query;

  // Validate and sanitize pagination parameters
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 8)); // Max 100 items per page

  const filter = {};

  if (search && typeof search === "string") {
    const safeSearch = escapeRegex(search);
    filter.$or = [
      { title: { $regex: safeSearch, $options: "i" } },
      { instructorName: { $regex: safeSearch, $options: "i" } },
    ];
  }

  if (category && typeof category === "string") {
    filter.category = category;
  }

  if (tags && typeof tags === "string") {
    const tagArray = tags.split(",").map(t => t.trim()).filter(t => t); // "mern,react"
    if (tagArray.length > 0) {
      filter.tags = { $in: tagArray };
    }
  }

  let sortObj = {};
  if (sort === "price_asc") sortObj.price = 1;
  if (sort === "price_desc") sortObj.price = -1;

  const skip = (pageNum - 1) * limitNum;

  const [courses, total] = await Promise.all([
    Course.find(filter)
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum),
    Course.countDocuments(filter),
  ]);

  return {
    courses: courses.map(stripQuizAnswers),
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
  };
};

const getCourseById = async (id) => {
  const course = await Course.findById(id);
  if (!course) throw new AppError(404, "Course not found");
  return stripQuizAnswers(course);
};

module.exports = { getCourses, getCourseById };
