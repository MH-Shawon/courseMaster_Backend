
const { z } = require("zod");

const objectIdLike = z.string().min(1);

const submitQuizSchema = z.object({
  courseId: objectIdLike,
  lessonId: objectIdLike,
  answers: z.array(z.number().int().min(0)),
});

const submitAssignmentSchema = z.object({
  courseId: objectIdLike,
  lessonId: objectIdLike,
  answerType: z.enum(["text", "link"]),
  answer: z.string().min(1),
});

const reviewAssignmentSchema = z.object({
  status: z.enum(["submitted", "reviewed"]).optional(),
  grade: z.number().min(0).max(100).optional(),
  reviewNotes: z.string().optional(),
});

module.exports = { submitQuizSchema, submitAssignmentSchema, reviewAssignmentSchema };
