// validation schemas for enrolment and admin user actions

const { z } = require("zod");

const enrollCourseSchema = z.object({
  // Accepts the batch _id or the batch index ("0", "1") the frontend
  // sends; see resolveBatchId in enrollment.service.js.
  batchId: z.string().optional(),
});

const completeLessonSchema = z.object({
  lessonId: z.string().min(1),
});

const updateUserRoleSchema = z.object({
  role: z.enum(["student", "admin"]),
});

module.exports = { enrollCourseSchema, completeLessonSchema, updateUserRoleSchema };
