const User = require('../models/User');
const Settings = require('../models/Settings');
const ApiResponse = require('../utils/ApiResponse');
const AppError = require('../utils/AppError');
const {
  generateSecurePassword,
  hashPassword,
  comparePassword,
  validatePasswordPolicy,
} = require('../utils/password');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { sendWelcomeEmail, sendOTPEmail } = require('../services/emailService');
const { logActivity } = require('../services/activityService');

const getClientInfo = (req) => ({
  ipAddress: req.ip || req.headers['x-forwarded-for'] || req.connection?.remoteAddress,
  userAgent: req.headers['user-agent'] || '',
  device: req.headers['user-agent']?.includes('Mobile') ? 'Mobile' : 'Desktop',
});


exports.createEmployee = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      department,
      role,
      designation,
      employeeId,
      joiningDate,
    } = req.body;

    // 1. Check for duplicate employee
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedEmployeeId = employeeId.trim();

    const existing = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { employeeId: normalizedEmployeeId },
      ],
    });

    if (existing) {
      return next(
        new AppError(
          'Employee with this email or ID already exists.',
          400
        )
      );
    }

    // 2. Generate unique username
    const baseUsername =
      normalizedEmail.split('@')[0].replace(/[^a-z0-9]/g, '') || 'employee';

    let username = baseUsername;
    let counter = 1;

    while (await User.findOne({ username })) {
      username = `${baseUsername}${counter++}`;
    }

    // 3. Generate temporary password and hash it
    const plainPassword = generateSecurePassword(12);
    const hashedPassword = await hashPassword(plainPassword);

    // 4. Create employee in MongoDB
    const employee = await User.create({
      name,
      email: normalizedEmail,
      phone,
      department,
      role: role || 'employee',
      designation,
      employeeId: normalizedEmployeeId,
      joiningDate: joiningDate || new Date(),
      username,
      password: hashedPassword,
      mustChangePassword: true,
      profileImage: req.file
        ? `/uploads/profiles/${req.file.filename}`
        : '',
    });

    // 5. Get login URL
    let configuredLoginUrl = '';

    try {
      const settings = await Settings.findOne();
      configuredLoginUrl = settings?.loginUrl || '';
    } catch (error) {
      console.error('Settings lookup failed:', error.message);
    }

    const frontendUrl = (
      process.env.FRONTEND_URL || 'http://localhost:3001'
    ).replace(/\/+$/, '');

    const loginUrl =
      configuredLoginUrl ||
      (frontendUrl.endsWith('/login')
        ? frontendUrl
        : `${frontendUrl}/login`);

    // 6. Send welcome email independently
    let emailSent = false;

    try {
      await sendWelcomeEmail(
        employee,
        username,
        plainPassword,
        loginUrl
      );

      emailSent = true;
      console.log(`Welcome email sent to ${normalizedEmail}`);
    } catch (emailError) {
      console.error(
        'Welcome email failed:',
        emailError.message
      );
    }

    // 7. Record activity independently
    try {
      await logActivity({
        user: req.user._id,
        action: 'employee_created',
        description: `Created employee ${name} (${normalizedEmployeeId})`,
        ...getClientInfo(req),
      });
    } catch (activityError) {
      console.error(
        'Activity logging failed:',
        activityError.message
      );
    }

    // 8. Prepare employee response
    const employeeData = employee.toObject();
    delete employeeData.password;

    // 9. Return employee details and email status
    return ApiResponse.success(
      res,
      {
        ...employeeData,
        username,
        temporaryPassword: plainPassword,
        loginUrl,
        emailSent,
      },
      emailSent
        ? 'Employee created successfully. Welcome email sent.'
        : 'Employee created successfully, but welcome email failed. Share the temporary credentials securely.',
      201
    );

  } catch (error) {
    next(error);
  }
};


exports.login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const clientInfo = getClientInfo(req);

    const user = await User.findOne({ username: username.toLowerCase() }).select('+password +refreshToken');
    if (!user || !user.isActive) {
      return next(new AppError('Invalid credentials.', 401));
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      user.loginHistory.push({ ...clientInfo, success: false });
      await user.save({ validateBeforeSave: false });
      return next(new AppError('Invalid credentials.', 401));
    }

    const payload = { id: user._id, role: user.role };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    user.refreshToken = refreshToken;
    user.lastLogin = new Date();
    user.loginHistory.push({ ...clientInfo, success: true });
    user.sessions.push({ token: refreshToken, ...clientInfo, isActive: true });
    if (user.loginHistory.length > 50) user.loginHistory = user.loginHistory.slice(-50);
    if (user.sessions.length > 20) user.sessions = user.sessions.slice(-20);
    await user.save({ validateBeforeSave: false });

    await logActivity({
      user: user._id,
      action: 'login',
      description: `${user.name} logged in`,
      ...clientInfo,
    });

    const userData = user.toObject();
    delete userData.password;
    delete userData.refreshToken;
    delete userData.otp;

    return ApiResponse.success(res, {
      user: userData,
      accessToken,
      refreshToken,
      mustChangePassword: user.mustChangePassword,
    }, 'Login successful');
  } catch (error) {
    next(error);
  }
};

exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return next(new AppError('Refresh token required.', 400));

    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.id).select('+refreshToken');

    if (!user || user.refreshToken !== refreshToken) {
      return next(new AppError('Invalid refresh token.', 401));
    }

    const payload = { id: user._id, role: user.role };
    const newAccessToken = generateAccessToken(payload);
    const newRefreshToken = generateRefreshToken(payload);

    user.refreshToken = newRefreshToken;
    await user.save({ validateBeforeSave: false });

    return ApiResponse.success(res, {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    }, 'Token refreshed');
  } catch (error) {
    return next(new AppError('Invalid or expired refresh token.', 401));
  }
};

exports.logout = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('+refreshToken');
    if (user) {
      user.refreshToken = undefined;
      const activeSession = user.sessions.find((s) => s.isActive);
      if (activeSession) {
        activeSession.isActive = false;
        activeSession.logoutAt = new Date();
      }
      await user.save({ validateBeforeSave: false });
    }

    await logActivity({
      user: req.user._id,
      action: 'logout',
      description: `${req.user.name} logged out`,
      ...getClientInfo(req),
    });

    return ApiResponse.success(res, null, 'Logged out successfully');
  } catch (error) {
    next(error);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    if (!user.mustChangePassword) {
      const isMatch = await comparePassword(currentPassword, user.password);
      if (!isMatch) return next(new AppError('Current password is incorrect.', 400));
    }

    const settings = await Settings.findOne();
    const policyErrors = validatePasswordPolicy(newPassword, settings?.passwordPolicy);
    if (policyErrors.length) return next(new AppError(policyErrors.join(' '), 400));

    user.password = await hashPassword(newPassword);
    user.mustChangePassword = false;
    await user.save();

    await logActivity({
      user: user._id,
      action: 'password_changed',
      description: 'Password changed',
      ...getClientInfo(req),
    });

    return ApiResponse.success(res, null, 'Password changed successfully');
  } catch (error) {
    next(error);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+otp +otpExpiry');
    if (!user) return next(new AppError('No account found with this email.', 404));

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.otp = await hashPassword(otp);
    user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    try {
      await sendOTPEmail(user, otp);
    } catch (mailError) {
      console.error('OTP email failed:', mailError.message);
      // In development, log OTP so you can still test without perfect SMTP
      if (process.env.NODE_ENV !== 'production') {
        console.log(`[DEV] OTP for ${user.email}: ${otp}`);
      }
      return next(
        new AppError(
          `Failed to send OTP email: ${mailError.message}. Check SMTP_USER and SMTP_PASS in backend/.env`,
          502
        )
      );
    }

    return ApiResponse.success(res, null, 'OTP sent to your email');
  } catch (error) {
    next(error);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+otp +otpExpiry +password');

    if (!user || !user.otp || !user.otpExpiry || user.otpExpiry < new Date()) {
      return next(new AppError('OTP expired or invalid.', 400));
    }

    const isValidOtp = await comparePassword(otp, user.otp);
    if (!isValidOtp) return next(new AppError('Invalid OTP.', 400));

    const settings = await Settings.findOne();
    const policyErrors = validatePasswordPolicy(newPassword, settings?.passwordPolicy);
    if (policyErrors.length) return next(new AppError(policyErrors.join(' '), 400));

    user.password = await hashPassword(newPassword);
    user.otp = undefined;
    user.otpExpiry = undefined;
    user.mustChangePassword = false;
    await user.save();

    await logActivity({
      user: user._id,
      action: 'password_changed',
      description: 'Password reset via OTP',
      ...getClientInfo(req),
    });

    return ApiResponse.success(res, null, 'Password reset successfully');
  } catch (error) {
    next(error);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    return ApiResponse.success(res, user);
  } catch (error) {
    next(error);
  }
};

exports.getLoginHistory = async (req, res, next) => {
  try {
    const userId = req.user.role === 'admin' && req.query.userId ? req.query.userId : req.user._id;
    const user = await User.findById(userId).select('loginHistory sessions name');
    return ApiResponse.success(res, {
      loginHistory: user.loginHistory?.reverse() || [],
      sessions: user.sessions?.reverse() || [],
    });
  } catch (error) {
    next(error);
  }
};