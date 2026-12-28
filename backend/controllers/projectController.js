const Project = require('../models/Project');
const Task = require('../models/Task');
const ApiResponse = require('../utils/ApiResponse');
const AppError = require('../utils/AppError');
const { logActivity } = require('../services/activityService');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');

exports.createProject = async (req, res, next) => {
  try {
    const project = await Project.create({
      ...req.body,
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });

    await logActivity({
      user: req.user._id,
      action: 'project_created',
      description: `Created project: ${project.name}`,
      ipAddress: req.ip,
    });

    return ApiResponse.success(res, project, 'Project created successfully', 201);
  } catch (error) {
    next(error);
  }
};

exports.getProjects = async (req, res, next) => {
  try {
    const { page, limit, skip, sort } = getPagination(req.query);
    const filter = {};

    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { clientName: { $regex: req.query.search, $options: 'i' } },
      ];
    }
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;

    if (req.user.role === 'employee') {
      filter.$or = [
        { teamMembers: req.user._id },
        { createdBy: req.user._id },
      ];
    }

    const [projects, total] = await Promise.all([
      Project.find(filter)
        .populate('teamMembers', 'name profileImage')
        .populate('createdBy', 'name')
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Project.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, projects, buildPaginationMeta(total, page, limit));
  } catch (error) {
    next(error);
  }
};

exports.getProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('teamMembers', 'name email profileImage department')
      .populate('createdBy', 'name')
      .populate('updatedBy', 'name');

    if (!project) return next(new AppError('Project not found.', 404));

    const tasks = await Task.find({ project: project._id })
      .populate('assignedTo', 'name profileImage')
      .sort({ order: 1 });

    return ApiResponse.success(res, { ...project.toObject(), tasks });
  } catch (error) {
    next(error);
  }
};

exports.updateProject = async (req, res, next) => {
  try {
    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedBy: req.user._id },
      { new: true, runValidators: true }
    );

    if (!project) return next(new AppError('Project not found.', 404));

    await logActivity({
      user: req.user._id,
      action: 'project_updated',
      description: `Updated project: ${project.name}`,
      ipAddress: req.ip,
    });

    return ApiResponse.success(res, project, 'Project updated successfully');
  } catch (error) {
    next(error);
  }
};

exports.deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return next(new AppError('Project not found.', 404));
    return ApiResponse.success(res, null, 'Project deleted successfully');
  } catch (error) {
    next(error);
  }
};

exports.updateProjectProgress = async (projectId) => {
  const tasks = await Task.find({ project: projectId });
  if (!tasks.length) return;
  const progress = Math.round(tasks.reduce((sum, t) => sum + (t.progress || 0), 0) / tasks.length);
  await Project.findByIdAndUpdate(projectId, { progress });
};
