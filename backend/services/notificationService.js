const Notification = require('../models/Notification');

let io = null;

const setIO = (socketIO) => {
  io = socketIO;
};

const createNotification = async ({ recipient, title, message, type = 'general', link, metadata }) => {
  const notification = await Notification.create({
    recipient,
    title,
    message,
    type,
    link,
    metadata,
  });

  if (io) {
    io.to(`user_${recipient}`).emit('notification', notification);
  }

  return notification;
};

const notifyMultiple = async (recipients, data) => {
  const notifications = await Promise.all(
    recipients.map((recipient) => createNotification({ ...data, recipient }))
  );
  return notifications;
};

module.exports = { setIO, createNotification, notifyMultiple };
