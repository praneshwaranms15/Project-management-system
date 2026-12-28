const bcrypt = require('bcryptjs');

/**
 * Generate a secure random password with uppercase, lowercase, number, and special character.
 */
const generateSecurePassword = (length = 12) => {
  const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lower = 'abcdefghijklmnopqrstuvwxyz';
  const numbers = '0123456789';
  const special = '!@#$%^&*';
  const all = upper + lower + numbers + special;

  let password = [
    upper[Math.floor(Math.random() * upper.length)],
    lower[Math.floor(Math.random() * lower.length)],
    numbers[Math.floor(Math.random() * numbers.length)],
    special[Math.floor(Math.random() * special.length)],
  ];

  for (let i = password.length; i < length; i++) {
    password.push(all[Math.floor(Math.random() * all.length)]);
  }

  return password.sort(() => Math.random() - 0.5).join('');
};

const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
};

const comparePassword = async (password, hashedPassword) => {
  return bcrypt.compare(password, hashedPassword);
};

const validatePasswordPolicy = (password, policy = {}) => {
  const {
    minLength = 8,
    requireUppercase = true,
    requireLowercase = true,
    requireNumber = true,
    requireSpecial = true,
  } = policy;

  const errors = [];
  if (password.length < minLength) errors.push(`Password must be at least ${minLength} characters`);
  if (requireUppercase && !/[A-Z]/.test(password)) errors.push('Password must contain an uppercase letter');
  if (requireLowercase && !/[a-z]/.test(password)) errors.push('Password must contain a lowercase letter');
  if (requireNumber && !/[0-9]/.test(password)) errors.push('Password must contain a number');
  if (requireSpecial && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('Password must contain a special character');
  }
  return errors;
};

module.exports = {
  generateSecurePassword,
  hashPassword,
  comparePassword,
  validatePasswordPolicy,
};
