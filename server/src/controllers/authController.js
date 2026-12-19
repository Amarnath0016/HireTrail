// Handles user registration, login, and fetching the currently authenticated user.

import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

// Signs a JWT containing the user's ID so clients can authenticate subsequent requests.
function generateToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  // Read token lifetime from env so expiry can be tuned per environment without code changes.
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn,
  });
}

// Registers a new user account, hashes the password via the User model hook, and returns a JWT.
const registerUser = asyncHandler(async function registerUserHandler(req, res) {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new ApiError(400, 'Email is already registered');
  }

  const user = await User.create({ name, email, password });
  const token = generateToken(user._id);

  res.status(201).json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  });
});

// Authenticates an existing user by email and password and returns a JWT.
const loginUser = asyncHandler(async function loginUserHandler(req, res) {
  // 1. Read the submitted email and password from the request body.
  const { email, password } = req.body;

  // 2. Find the user by email and explicitly select the password hash, which is hidden by default.
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

  // 3. Reject with 401 if no user exists with that email address.
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  // 4. Compare the plain-text password against the user's stored bcrypt hash.
  const isPasswordMatch = await user.comparePassword(password);

  // 5. Reject with 401 if the entered password does not match the stored hash.
  if (!isPasswordMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  // 6. Generate a signed JWT containing the user's ID for future requests.
  const token = generateToken(user._id);

  // 7. Return the token and safe user fields without including the password hash.
  res.status(200).json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  });
});

// Returns the profile of the currently logged-in user attached by auth middleware.
function getCurrentUser(req, res) {
  res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
    },
  });
}

export { registerUser, loginUser, getCurrentUser };
