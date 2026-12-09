// validation schemas for courses (admin create/update)

const { z } = require("zod");

const quizQuestionSchema = z.object({
  question: z.string().min(1),
  options: z.array(z.string()).min(2),
  correctIndex: z.number().int().min(0),
});

const lessonSchema = z.object({
  title: z.string().min(1),
  videoUrl: z.string().optional(),
  liveClassLink: z.string().optional(),
  liveClassDate: z.string().optional(),
  assignmentPrompt: z.string().optional(),
  quiz: z.array(quizQuestionSchema).optional(),
});

const moduleSchema = z.object({
  title: z.string().min(1),
  lessons: z.array(lessonSchema).optional(),
});

const batchSchema = z.object({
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

// Update accepts any subset of the create fields.
const updateCourseSchema = createCourseSchema.partial();

module.exports = { createCourseSchema, updateCourseSchema };
