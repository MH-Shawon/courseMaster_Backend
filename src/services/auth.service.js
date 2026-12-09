// authentication service

const bcrypt = require("bcrypt");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const { AppError } = require("../utils/errors");
const { sendWelcomeEmail } = require("./email.service");

const register = async ({ name, email, password, adminKey }) => {
  const exists = await User.findOne({ email });
  if (exists) throw new AppError(400, "Email already registered");

  const passwordHash = await bcrypt.hash(password, 10);

  // Role is never taken from the request body. Everyone registers as a
  // student unless they supply the admin registration key, which must
  // match ADMIN_REGISTRATION_KEY. If the key is wrong (or the server has
  // no key configured) registration as admin is refused, not silently
  // downgraded, so a bad key cannot be mistaken for success.
  let role = "student";
  if (adminKey) {
    const serverKey = process.env.ADMIN_REGISTRATION_KEY;
    if (!serverKey || adminKey !== serverKey) {
      throw new AppError(403, "Invalid admin registration key");
    }
    role = "admin";
  }

  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
  });

  const token = generateToken({ id: user._id, role: user.role });

  // Send welcome email (non-blocking - don't wait for it)
  sendWelcomeEmail(user.email, user.name).catch(err => {
    console.error('Email sending failed (non-critical):', err.message);
  });

  return {
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  };
};

const login = async ({ email, password }) => {
  const user = await User.findOne({ email });
  if (!user) throw new AppError(401, "Invalid email or password");

  // bcrypt.compare, not plaintext equality: the stored value is a hash.
  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) throw new AppError(401, "Invalid email or password");

  if (user.isBanned) throw new AppError(403, "Your account has been banned");

  const token = generateToken({ id: user._id, role: user.role });

  return {
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  };
};

const getMe = async (userId) => {
  const user = await User.findById(userId).select("-passwordHash");
  if (!user) throw new AppError(404, "User not found");
  if (user.isBanned) throw new AppError(403, "Your account has been banned");
  return user;
};

module.exports = { register, login, getMe };
