
const { z } = require("zod");

const quizQuestionSchema = z.object({
  _id: z.string().optional(),
  question: z.string().min(1),
  options: z.array(z.string()).min(2),
  correctIndex: z.number().int().min(0),
});

const lessonSchema = z.object({
  _id: z.string().optional(),
  title: z.string().min(1),
  videoUrl: z.string().optional(),
  liveClassLink: z.string().optional(),
  liveClassDate: z.string().optional(),
  assignmentPrompt: z.string().optional(),
  quiz: z.array(quizQuestionSchema).optional(),
});

const moduleSchema = z.object({
  _id: z.string().optional(),
  title: z.string().min(1),
  lessons: z.array(lessonSchema).optional(),
});

const batchSchema = z.object({
  _id: z.string().optional(),
  name: z.string().min(1),
  startDate: z.string().optional(),
});

const createCourseSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  instructorName: z.string().min(1),
  price: z.number().min(0),
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
  syllabus: z.array(moduleSchema).optional(),
  batches: z.array(batchSchema).optional(),
});

const updateQuizQuestionSchema = quizQuestionSchema.extend({
  correctIndex: z.number().int().min(0).optional(),
});

const updateLessonSchema = lessonSchema.extend({
  quiz: z.array(updateQuizQuestionSchema).optional(),
});

const updateModuleSchema = moduleSchema.extend({
  lessons: z.array(updateLessonSchema).optional(),
});

const updateCourseSchema = createCourseSchema
  .extend({ syllabus: z.array(updateModuleSchema).optional() })
  .partial();

module.exports = { createCourseSchema, updateCourseSchema };
