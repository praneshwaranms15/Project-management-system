const Task = require('../models/Task');
const SubTask = require('../models/SubTask');
const Comment = require('../models/Comment');
const ApiResponse = require('../utils/ApiResponse');
const AppError = require('../utils/AppError');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { updateProjectProgress } = require('./projectController');

exports.createTask = async (req, res, next) => {
  try {
    const taskData = {
      ...req.body,
      createdBy: req.user._id,
      updatedBy: req.user._id,
      activityLog: [{ action: 'created', performedBy: req.user._id, details: 'Task created' }],
    };

    if (req.file) {
      taskData.attachments = [{ filename: req.file.filename, path: `/uploads/attachments/${req.file.filename}` }];
    }

    const task = await Task.create(taskData);

    if (task.assignedTo) {
      await createNotification({
        recipient: task.assignedTo,
        title: 'New Task Assigned',
        message: `You have been assigned: ${task.name}`,
        type: 'task_assigned',
        link: `/tasks/${task._id}`,
      });
    }

    await logActivity({
      user: req.user._id,
      action: 'task_created',
      description: `Created task: ${task.name}`,
      ipAddress: req.ip,
    });

    if (task.project) await updateProjectProgress(task.project);

    const populated = await Task.findById(task._id)
      .populate('assignedTo', 'name profileImage')
      .populate('project', 'name')
      .populate('createdBy', 'name');

    return ApiResponse.success(res, populated, 'Task created successfully', 201);
  } catch (error) {
    next(error);
  }
};

exports.getTasks = async (req, res, next) => {
  try {
    const { page, limit, skip, sort } = getPagination(req.query);
    const filter = {};

    if (req.user.role === 'employee') {
      filter.assignedTo = req.user._id;
    } else if (req.query.assignedTo) {
      filter.assignedTo = req.query.assignedTo;
    }

    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.project) filter.project = req.query.project;
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .populate('assignedTo', 'name profileImage department')
        .populate('project', 'name')
        .populate('createdBy', 'name')
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Task.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, tasks, buildPaginationMeta(total, page, limit));
  } catch (error) {
    next(error);
  }
};

exports.getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'name email profileImage department')
      .populate('project', 'name clientName')
      .populate('createdBy', 'name')
      .populate('updatedBy', 'name')
      .populate('dependencies', 'name status')
      .populate('activityLog.performedBy', 'name');

    if (!task) return next(new AppError('Task not found.', 404));

    const [subtasks, comments] = await Promise.all([
      SubTask.find({ task: task._id }).sort({ order: 1 }),
      Comment.find({ task: task._id }).populate('author', 'name profileImage').sort({ createdAt: -1 }),
    ]);

    return ApiResponse.success(res, { ...task.toObject(), subtasks, comments });
  } catch (error) {
    next(error);
  }
};

exports.updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return next(new AppError('Task not found.', 404));

    if (req.user.role === 'employee' && task.assignedTo?.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized to update this task.', 403));
    }

    const prevStatus = task.status;
    const prevAssignee = task.assignedTo?.toString();

    const allowed = [
      'name', 'description', 'assignedTo', 'priority', 'status', 'progress',
      'estimatedHours', 'actualHours', 'startDate', 'endDate', 'completionNotes',
      'dependencies', 'order', 'project',
    ];

    allowed.forEach((field) => {
      if (req.body[field] !== undefined) task[field] = req.body[field];
    });

    if (req.file) {
      task.screenshots.push({
        filename: req.file.filename,
        path: `/uploads/screenshots/${req.file.filename}`,
      });
    }

    if (req.files?.screenshots) {
      req.files.screenshots.forEach((f) => {
        task.screenshots.push({ filename: f.filename, path: `/uploads/screenshots/${f.filename}` });
      });
    }

    if (task.status === 'completed' && prevStatus !== 'completed') {
      task.completedAt = new Date();
      task.progress = 100;
    }

    task.updatedBy = req.user._id;
    task.activityLog.push({
      action: 'updated',
      performedBy: req.user._id,
      details: `Updated: ${Object.keys(req.body).join(', ')}`,
    });

    await task.save();

    if (task.assignedTo && task.assignedTo.toString() !== prevAssignee) {
      await createNotification({
        recipient: task.assignedTo,
        title: 'New Task Assigned',
        message: `You have been assigned: ${task.name}`,
        type: 'task_assigned',
        link: `/tasks/${task._id}`,
      });
    } else if (task.assignedTo) {
      await createNotification({
        recipient: task.assignedTo,
        title: 'Task Updated',
        message: `Task "${task.name}" was updated`,
        type: 'task_updated',
        link: `/tasks/${task._id}`,
      });
    }

    await logActivity({
      user: req.user._id,
      action: 'task_updated',
      description: `Updated task: ${task.name}`,
      ipAddress: req.ip,
    });

    if (task.project) await updateProjectProgress(task.project);

    const populated = await Task.findById(task._id)
      .populate('assignedTo', 'name profileImage')
      .populate('project', 'name');

    return ApiResponse.success(res, populated, 'Task updated successfully');
  } catch (error) {
    next(error);
  }
};

exports.deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return next(new AppError('Task not found.', 404));
    await SubTask.deleteMany({ task: task._id });
    await Comment.deleteMany({ task: task._id });
    if (task.project) await updateProjectProgress(task.project);
    return ApiResponse.success(res, null, 'Task deleted successfully');
  } catch (error) {
    next(error);
  }
};

exports.reorderTasks = async (req, res, next) => {
  try {
    const { tasks } = req.body; // [{ id, status, order }]
    await Promise.all(
      tasks.map((t) =>
        Task.findByIdAndUpdate(t.id, {
          status: t.status,
          order: t.order,
          updatedBy: req.user._id,
        })
      )
    );
    return ApiResponse.success(res, null, 'Tasks reordered successfully');
  } catch (error) {
    next(error);
  }
};

exports.addComment = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return next(new AppError('Task not found.', 404));

    const comment = await Comment.create({
      task: task._id,
      author: req.user._id,
      content: req.body.content,
    });

    task.activityLog.push({
      action: 'comment',
      performedBy: req.user._id,
      details: 'Added a comment',
    });
    await task.save();

    const populated = await Comment.findById(comment._id).populate('author', 'name profileImage');
    return ApiResponse.success(res, populated, 'Comment added', 201);
  } catch (error) {
    next(error);
  }
};

exports.createSubTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return next(new AppError('Task not found.', 404));

    const count = await SubTask.countDocuments({ task: task._id });
    const subtask = await SubTask.create({
      task: task._id,
      title: req.body.title,
      order: count,
      createdBy: req.user._id,
    });

    return ApiResponse.success(res, subtask, 'Subtask created', 201);
  } catch (error) {
    next(error);
  }
};

exports.updateSubTask = async (req, res, next) => {
  try {
    const subtask = await SubTask.findById(req.params.subtaskId);
    if (!subtask) return next(new AppError('Subtask not found.', 404));

    if (req.body.title !== undefined) subtask.title = req.body.title;
    if (req.body.isCompleted !== undefined) {
      subtask.isCompleted = req.body.isCompleted;
      subtask.progress = req.body.isCompleted ? 100 : 0;
      subtask.completedAt = req.body.isCompleted ? new Date() : null;
    }
    if (req.body.progress !== undefined) subtask.progress = req.body.progress;

    await subtask.save();

    // Update parent task progress based on subtasks
    const subtasks = await SubTask.find({ task: subtask.task });
    if (subtasks.length) {
      const avgProgress = Math.round(subtasks.reduce((s, st) => s + st.progress, 0) / subtasks.length);
      await Task.findByIdAndUpdate(subtask.task, { progress: avgProgress });
    }

    return ApiResponse.success(res, subtask, 'Subtask updated');
  } catch (error) {
    next(error);
  }
};

exports.deleteSubTask = async (req, res, next) => {
  try {
    const subtask = await SubTask.findByIdAndDelete(req.params.subtaskId);
    if (!subtask) return next(new AppError('Subtask not found.', 404));
    return ApiResponse.success(res, null, 'Subtask deleted');
  } catch (error) {
    next(error);
  }
};

exports.getKanban = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'employee') filter.assignedTo = req.user._id;
    if (req.query.project) filter.project = req.query.project;

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name profileImage')
      .populate('project', 'name')
      .sort({ order: 1 });

    const columns = {
      pending: [],
      in_progress: [],
      testing: [],
      completed: [],
      blocked: [],
    };

    tasks.forEach((t) => {
      if (columns[t.status]) columns[t.status].push(t);
    });

    return ApiResponse.success(res, columns);
  } catch (error) {
    next(error);
  }
};
