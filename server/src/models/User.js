// Defines the Mongoose User schema and handles password hashing and comparison.

import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      // Exclude password from query results unless explicitly requested with .select('+password').
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

// Hashes the user's password before saving so plain-text passwords are never stored in MongoDB.
userSchema.pre('save', async function hashPasswordBeforeSave() {
  // Skip hashing when updating other fields like name or email so the existing hash is preserved.
  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compares a plain-text login password against the stored bcrypt hash.
userSchema.methods.comparePassword = async function comparePassword(enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);

export default User;
