const asyncHandler = require('express-async-handler');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
} = require('../utils/generateTokens');

const REFRESH_COOKIE_NAME = 'refreshToken';

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/api/auth',
};

// @desc    Register a new user
// @route   POST /api/auth/signup
// @access  Public
const signup = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    res.status(400);
    throw new Error('User with this email already exists');
  }

  const user = await User.create({ name, email, password });

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  user.refreshTokens = [hashToken(refreshToken)];
  await user.save();

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, cookieOptions);

  res.status(201).json({
    success: true,
    accessToken,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public (rate limited: 3 req / 10 min)
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password +refreshTokens');
  if (!user || !(await user.comparePassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // keep last 5 refresh tokens max (multi-device support, bounded growth)
  user.refreshTokens = [...(user.refreshTokens || []), hashToken(refreshToken)].slice(-5);
  await user.save();

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, cookieOptions);

  res.status(200).json({
    success: true,
    accessToken,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
});

// @desc    Refresh access token using refresh token cookie
// @route   POST /api/auth/refresh-token
// @access  Public (requires valid refresh cookie)
const refreshAccessToken = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) {
    res.status(401);
    throw new Error('No refresh token provided');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    res.status(401);
    throw new Error('Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.id).select('+refreshTokens');
  if (!user) {
    res.status(401);
    throw new Error('User no longer exists');
  }

  const tokenHash = hashToken(token);
  if (!user.refreshTokens.includes(tokenHash)) {
    // token reuse or logged out - invalidate all sessions for safety
    user.refreshTokens = [];
    await user.save();
    res.status(401);
    throw new Error('Refresh token not recognized, please login again');
  }

  // rotate refresh token
  const newRefreshToken = generateRefreshToken(user);
  user.refreshTokens = user.refreshTokens
    .filter((t) => t !== tokenHash)
    .concat(hashToken(newRefreshToken));
  await user.save();

  const newAccessToken = generateAccessToken(user);

  res.cookie(REFRESH_COOKIE_NAME, newRefreshToken, cookieOptions);
  res.status(200).json({ success: true, accessToken: newAccessToken });
});

// @desc    Logout user - invalidate refresh token
// @route   POST /api/auth/logout
// @access  Private
const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (token) {
    const tokenHash = hashToken(token);
    await User.updateOne(
      { refreshTokens: tokenHash },
      { $pull: { refreshTokens: tokenHash } }
    );
  }
  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});

// @desc    Get current logged-in user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

module.exports = { signup, login, refreshAccessToken, logout, getMe };
