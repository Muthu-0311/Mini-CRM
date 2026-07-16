const express = require('express');
const router = express.Router();
const {
  signup,
  login,
  refreshAccessToken,
  logout,
  getMe,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { signupValidation, loginValidation } = require('../middleware/validators');
const { loginLimiter } = require('../middleware/rateLimiter');

router.post('/signup', signupValidation, signup);
router.post('/login', loginLimiter, loginValidation, login);
router.post('/refresh-token', refreshAccessToken);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);

module.exports = router;
