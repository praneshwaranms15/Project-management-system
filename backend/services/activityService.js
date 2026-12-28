const ActivityLog = require('../models/ActivityLog');

const logActivity = async ({ user, action, description, ipAddress, userAgent, metadata }) => {
  try {
    await ActivityLog.create({
      user,
      action,
      description,
      ipAddress,
      userAgent,
      metadata,
    });
  } catch (error) {
    console.error('Activity log failed:', error.message);
  }
};

module.exports = { logActivity };
