const User = require("../models/User");
const Enrollment = require("../models/Enrollment");
const QuizSubmission = require("../models/QuizSubmission");
const AssignmentSubmission = require("../models/AssignmentSubmission");
const { AppError, parsePagination } = require("../utils/errors");

const getAllUsers = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const [items, total] = await Promise.all([
    User.find().select("-passwordHash").sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(),
  ]);
  return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
};

const deleteUser = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError(404, "User not found");
  await User.findByIdAndDelete(userId);
  // Delete the records that only make sense with this user, so they do
  // not stay behind as orphans.
  await Enrollment.deleteMany({ student: userId });
  await QuizSubmission.deleteMany({ student: userId });
  await AssignmentSubmission.deleteMany({ student: userId });
  return { message: "User deleted successfully" };
};

const updateUserRole = async (userId, role) => {
  if (!["student", "admin"].includes(role)) {
    throw new AppError(400, "Invalid role");
  }
  const user = await User.findByIdAndUpdate(
    userId,
    { role },
    { new: true, runValidators: true }
  ).select("-passwordHash");
  if (!user) throw new AppError(404, "User not found");
  return user;
};

const toggleBanUser = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError(404, "User not found");
  user.isBanned = !user.isBanned;
  await user.save();
  return User.findById(userId).select("-passwordHash");
};

module.exports = { getAllUsers, deleteUser, updateUserRole, toggleBanUser };
