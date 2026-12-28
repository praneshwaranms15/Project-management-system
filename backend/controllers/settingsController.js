const Settings = require('../models/Settings');
const Holiday = require('../models/Holiday');
const ApiResponse = require('../utils/ApiResponse');
const AppError = require('../utils/AppError');
const { resetTransporter } = require('../services/emailService');
const { logActivity } = require('../services/activityService');

exports.getSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }
    const safe = settings.toObject();
    if (safe.smtp) safe.smtp.pass = safe.smtp.pass ? '********' : '';
    return ApiResponse.success(res, safe);
  } catch (error) {
    next(error);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) settings = await Settings.create({});

    const parseField = (value) => {
      if (typeof value === 'string') {
        try {
          return JSON.parse(value);
        } catch {
          return value;
        }
      }
      return value;
    };

    const fields = [
      'companyName', 'workingHours', 'lunchDuration', 'timezone',
      'smtp', 'passwordPolicy', 'lateThresholdMinutes', 'autoLogoutMinutes', 'loginUrl',
    ];

    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        let value = parseField(req.body[field]);
        if (field === 'smtp' && value?.pass === '********') {
          const { pass, ...rest } = value;
          settings.smtp = { ...settings.smtp.toObject(), ...rest };
        } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          settings[field] = { ...settings[field]?.toObject?.() || settings[field], ...value };
        } else {
          settings[field] = value;
        }
      }
    });

    if (req.file) {
      settings.logo = `/uploads/logos/${req.file.filename}`;
    }

    await settings.save();
    resetTransporter();

    await logActivity({
      user: req.user._id,
      action: 'settings_updated',
      description: 'Updated company settings',
      ipAddress: req.ip,
    });

    const safe = settings.toObject();
    if (safe.smtp) safe.smtp.pass = safe.smtp.pass ? '********' : '';
    return ApiResponse.success(res, safe, 'Settings updated successfully');
  } catch (error) {
    next(error);
  }
};

exports.getHolidays = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.year) {
      const year = parseInt(req.query.year, 10);
      filter.date = {
        $gte: new Date(`${year}-01-01`),
        $lte: new Date(`${year}-12-31`),
      };
    }
    const holidays = await Holiday.find(filter).sort({ date: 1 });
    return ApiResponse.success(res, holidays);
  } catch (error) {
    next(error);
  }
};

exports.createHoliday = async (req, res, next) => {
  try {
    const holiday = await Holiday.create({ ...req.body, createdBy: req.user._id });
    return ApiResponse.success(res, holiday, 'Holiday created', 201);
  } catch (error) {
    next(error);
  }
};

exports.deleteHoliday = async (req, res, next) => {
  try {
    const holiday = await Holiday.findByIdAndDelete(req.params.id);
    if (!holiday) return next(new AppError('Holiday not found.', 404));
    return ApiResponse.success(res, null, 'Holiday deleted');
  } catch (error) {
    next(error);
  }
};
