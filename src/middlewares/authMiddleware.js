// middleware to authenticate JWT tokens

const jwt = require("jsonwebtoken");
const User = require("../models/User");

const authMiddleware = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header) {
    return res.status(401).json({ message: "Not authorized" });
  }

  const token = header.startsWith("Bearer ") ? header.split(" ")[1] : header;

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    // An invalid, expired or tampered token is rejected here, not passed on.
    return res.status(401).json({ message: "Not authorized" });
  }

  // Re-check the user in the database so a banned (or deleted) user
  // cannot keep using a token issued before the ban, and so the role
  // in req.user is current rather than whatever the token said at issue.
  try {
    const user = await User.findById(decoded.id).select("role isBanned");
    if (!user) {
      return res.status(401).json({ message: "Not authorized" });
    }
    if (user.isBanned) {
      return res.status(403).json({ message: "Your account has been banned" });
    }
    req.user = { id: String(user._id), role: user.role };
    next();
  } catch (err) {
    console.error("Auth middleware error:", err.message);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

module.exports = authMiddleware;
