require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');
const sanitizeRequest = require('./middleware/sanitize');
const swaggerUi = require('swagger-ui-express');
const cron = require('node-cron');

const connectDB = require('./config/db');
const swaggerSpec = require('./config/swagger');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { setIO } = require('./services/notificationService');
const { createNotification } = require('./services/notificationService');
const User = require('./models/User');
const Task = require('./models/Task');

// Routes
const authRoutes = require('./routes/authRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const leaveRoutes = require('./routes/leaveRoutes');
const projectRoutes = require('./routes/projectRoutes');
const taskRoutes = require('./routes/taskRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const reportRoutes = require('./routes/reportRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const calendarRoutes = require('./routes/calendarRoutes');
const searchRoutes = require('./routes/searchRoutes');
const extraRoutes = require('./routes/extraRoutes');

connectDB();

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:3001',
  'http://localhost:3000',
].filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
});

setIO(io);

io.on('connection', (socket) => {
  socket.on('join', (userId) => {
    socket.join(`user_${userId}`);
  });

  socket.on('chat_message', (data) => {
    io.to(`user_${data.recipientId}`).emit('chat_message', data);
  });

  socket.on('disconnect', () => {});
});

// Security & middleware
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser clients (no Origin) and configured frontends
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(compression());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(sanitizeRequest);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 200 : 1000,
  message: { success: false, message: 'Too many requests, please try again later.' },
});
app.use('/api', limiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many login attempts.' },
});
app.use('/api/auth/login', authLimiter);

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));

// Health check
app.get('/health', (req, res) => {
  res.json({ success: true, message: 'EWMS API is running', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/search', searchRoutes);
app.use('/api', extraRoutes);

// Cron: Birthday reminders at 8 AM
cron.schedule('0 8 * * *', async () => {
  try {
    const today = new Date();
    const employees = await User.find({
      isActive: true,
      $expr: {
        $and: [
          { $eq: [{ $dayOfMonth: '$dateOfBirth' }, today.getDate()] },
          { $eq: [{ $month: '$dateOfBirth' }, today.getMonth() + 1] },
        ],
      },
    });

    const allUsers = await User.find({ isActive: true });
    for (const emp of employees) {
      for (const user of allUsers) {
        if (user._id.toString() !== emp._id.toString()) {
          await createNotification({
            recipient: user._id,
            title: 'Birthday Reminder',
            message: `Today is ${emp.name}'s birthday!`,
            type: 'birthday',
          });
        }
      }
    }
  } catch (err) {
    console.error('Birthday cron error:', err.message);
  }
});

// Cron: Project deadline reminders at 9 AM
cron.schedule('0 9 * * *', async () => {
  try {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const end = new Date(tomorrow);
    end.setHours(23, 59, 59, 999);

    const tasks = await Task.find({
      endDate: { $gte: tomorrow, $lte: end },
      status: { $ne: 'completed' },
      assignedTo: { $exists: true },
    });

    for (const task of tasks) {
      await createNotification({
        recipient: task.assignedTo,
        title: 'Project Deadline',
        message: `Task "${task.name}" is due tomorrow`,
        type: 'project_deadline',
        link: `/tasks/${task._id}`,
      });
    }
  } catch (err) {
    console.error('Deadline cron error:', err.message);
  }
});

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API Docs: http://localhost:${PORT}/api-docs`);
});

module.exports = { app, server, io };
