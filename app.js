const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
// importing auth routes
const authRoutes = require("./src/routes/auth.routes");
// importing course routes
const courseRoutes = require("./src/routes/course.routes");
// importing admin routes
const adminRoutes = require("./src/routes/admin.routes");
// importing enrollment routes
const enrollmentRoutes = require("./src/routes/enrollment.routes");
// importing assignment routes
const assignmentRoutes = require("./src/routes/assignment.routes");
// importing quiz routes
const quizRoutes = require("./src/routes/quiz.routes");
// importing error handling middleware
const errorHandler = require("./src/middlewares/errorMiddleware");
// importing user model to ensure it's registered
const userRoutes = require("./src/routes/user.routes");

const connectDB = require("./src/config/db");

// Connect to database (non-blocking for serverless)
connectDB().catch((err) => {
  console.error("Initial DB connection failed:", err.message);
  // Don't throw - let individual requests handle connection
});

const app = express();

app.use(helmet());
// cors() already allows GET, POST, PATCH, PUT and DELETE. The old
// custom middleware overwrote Access-Control-Allow-Methods with
// "GET, POST" on every real response, breaking PATCH/DELETE in browsers.
app.use(cors());
app.use(express.json());

// Rate limiting: slow down brute-force login attempts.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many login attempts, please try again later" },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later" },
});
app.use("/api/auth/login", loginLimiter);
app.use("/api/auth", authLimiter);

// Middleware to ensure DB connection before handling requests
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("Database connection middleware error:", err.message);
    res.status(500).json({ message: "Database connection failed" });
  }
});

// health check
app.get("/", (req, res) => {
  res.send("Course Master Backend Running ✅");
});

// mounting auth routes
app.use("/api/auth", authRoutes);
// mounting course routes
app.use("/api/courses", courseRoutes);
// mounting admin routes
app.use("/api/admin", adminRoutes);
// mounting enrollment routes
app.use("/api/enrollments", enrollmentRoutes);
// mounting assignment routes
app.use("/api/assignments", assignmentRoutes);
// mounting quiz routes
app.use("/api/quizzes", quizRoutes);
// mounting user routes
app.use("/api/users", userRoutes);


// 404 handler (unknown routes)
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// global error handling middleware
app.use(errorHandler);

module.exports = app;
