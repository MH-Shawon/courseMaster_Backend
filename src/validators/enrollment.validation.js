
const { z } = require("zod");

const enrollCourseSchema = z.object({
  batchId: z.string().optional(),
});

const completeLessonSchema = z.object({
  lessonId: z.string().min(1),
});

const updateUserRoleSchema = z.object({
  role: z.enum(["student", "admin"]),
});

module.exports = { enrollCourseSchema, completeLessonSchema, updateUserRoleSchema };
