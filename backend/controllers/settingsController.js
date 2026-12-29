
const Settings = require('../models/Settings');
const Holiday = require('../models/Holiday');
const SparkOfTheDay = require('../models/SparkOfTheDay');
const ApiResponse = require('../utils/ApiResponse');
const AppError = require('../utils/AppError');
const { resetTransporter } = require('../services/emailService');
const { logActivity } = require('../services/activityService');

// COMPANY SETTINGS

exports.getSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) settings = await Settings.create({});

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
      'smtp', 'passwordPolicy', 'lateThresholdMinutes',
      'autoLogoutMinutes', 'loginUrl',
    ];

    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        const value = parseField(req.body[field]);

        if (field === 'smtp' && value?.pass === '********') {
          const { pass, ...rest } = value;
          settings.smtp = { ...settings.smtp.toObject(), ...rest };
        } else if (
          typeof value === 'object' &&
          value !== null &&
          !Array.isArray(value)
        ) {
          settings[field] = {
            ...settings[field]?.toObject?.() || settings[field],
            ...value,
          };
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

// HOLIDAYS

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
    const holiday = await Holiday.create({
      ...req.body,
      createdBy: req.user._id,
    });

    return ApiResponse.success(res, holiday, 'Holiday created', 201);
  } catch (error) {
    next(error);
  }
};

exports.deleteHoliday = async (req, res, next) => {
  try {
    const holiday = await Holiday.findByIdAndDelete(req.params.id);

    if (!holiday) {
      return next(new AppError('Holiday not found.', 404));
    }

    return ApiResponse.success(res, null, 'Holiday deleted');
  } catch (error) {
    next(error);
  }
};

// SPARK OF THE DAY

const getIndiaToday = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

const isValidDate = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return false;

  const parsed = new Date(`${date}T00:00:00.000Z`);

  return !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date;
};

// Admin: Get all quotes
exports.getSparks = async (req, res, next) => {
  try {
    const sparks = await SparkOfTheDay.find().sort({ date: -1 });
    return ApiResponse.success(res, sparks);
  } catch (error) {
    next(error);
  }
};

// Employee: Get today's quote (IST)
exports.getTodaySpark = async (req, res, next) => {
  try {
    const spark = await SparkOfTheDay.findOne({
      date: getIndiaToday(),
    });

    return ApiResponse.success(res, spark);
  } catch (error) {
    next(error);
  }
};

// Admin: Create quote
exports.createSpark = async (req, res, next) => {
  try {
    const { date, quote, author, category } = req.body;

    if (!isValidDate(date)) {
      return next(new AppError('Valid date (YYYY-MM-DD) is required.', 400));
    }

    if (!quote || !quote.trim()) {
      return next(new AppError('Quote text is required.', 400));
    }

    const spark = await SparkOfTheDay.create({
      date,
      quote: quote.trim(),
      author: author?.trim() || '',
      category: category?.trim() || '',
      image: req.file
        ? `/uploads/sparkImages/${req.file.filename}`
        : '',
      createdBy: req.user._id,
    });

    return ApiResponse.success(res, spark, 'Spark created successfully', 201);
  } catch (error) {
    if (error.code === 11000) {
      return next(new AppError('A quote already exists for this date.', 409));
    }
    next(error);
  }
};

// Admin: Update quote
exports.updateSpark = async (req, res, next) => {
  try {
    const spark = await SparkOfTheDay.findById(req.params.id);

    if (!spark) {
      return next(new AppError('Spark quote not found.', 404));
    }

    const { date, quote, author, category } = req.body;

    if (date !== undefined) {
      if (!isValidDate(date)) {
        return next(new AppError('Invalid date format.', 400));
      }
      spark.date = date;
    }

    if (quote !== undefined) {
      if (!quote.trim()) {
        return next(new AppError('Quote cannot be empty.', 400));
      }
      spark.quote = quote.trim();
    }

    if (author !== undefined) spark.author = author.trim();
    if (category !== undefined) spark.category = category.trim();

    if (req.file) {
      spark.image = `/uploads/sparkImages/${req.file.filename}`;
    }

    await spark.save();

    return ApiResponse.success(res, spark, 'Spark updated successfully');
  } catch (error) {
    if (error.code === 11000) {
      return next(new AppError('A quote already exists for this date.', 409));
    }
    next(error);
  }
};

// Admin: Delete quote
exports.deleteSpark = async (req, res, next) => {
  try {
    const spark = await SparkOfTheDay.findByIdAndDelete(req.params.id);

    if (!spark) {
      return next(new AppError('Spark quote not found.', 404));
    }

    return ApiResponse.success(res, null, 'Spark deleted successfully');
  } catch (error) {
    next(error);
  }
};
