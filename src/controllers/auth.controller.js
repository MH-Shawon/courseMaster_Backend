// controller for authentication routes

const authService = require("../services/auth.service");
const { sendError } = require("../utils/errors");

const register = async (req, res) => {
  try {
    const data = await authService.register(req.body);
    res.status(201).json(data);
  } catch (err) {
    sendError(res, err);
  }
};

const login = async (req, res) => {
  try {
    const data = await authService.login(req.body);
    res.json(data);
  } catch (err) {
    sendError(res, err);
  }
};

const me = async (req, res) => {
  try {
    const user = await authService.getMe(req.user.id);
    res.json(user);
  } catch (err) {
    sendError(res, err);
  }
};

module.exports = { register, login, me };

