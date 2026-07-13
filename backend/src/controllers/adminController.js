const asyncHandler = require('../middleware/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const Counter = require('../models/Counter');
const auditService = require('../services/auditService');
const { AUDIT_ACTIONS } = require('../constants');

const listCounters = asyncHandler(async (req, res) => {
  const counters = await Counter.find().sort({ counterId: 1 });
  new ApiResponse(res, 200, 'Counters.', { counters });
});

const createCounter = asyncHandler(async (req, res) => {
  const { counterId, name, location } = req.body;
  if (!counterId || !name) {
    throw ApiError.badRequest('Counter ID and name are required.', 'VALIDATION_ERROR');
  }
  const existing = await Counter.findOne({ counterId });
  if (existing) throw ApiError.conflict('A counter with that ID already exists.', 'COUNTER_EXISTS');

  const counter = await Counter.create({ counterId, name, location });

  await auditService.record({
    action: AUDIT_ACTIONS.COUNTER_CREATE,
    user: req.user._id,
    username: req.user.username,
    counter: counter._id,
    ...auditService.requestContext(req),
  });

  new ApiResponse(res, 201, 'Counter created.', { counter });
});

const updateCounter = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, location, isActive } = req.body;

  const counter = await Counter.findById(id);
  if (!counter) throw ApiError.notFound('That counter could not be found.', 'COUNTER_NOT_FOUND');

  if (name !== undefined) counter.name = name;
  if (location !== undefined) counter.location = location;
  if (isActive !== undefined) counter.isActive = isActive;
  await counter.save();

  await auditService.record({
    action: AUDIT_ACTIONS.COUNTER_UPDATE,
    user: req.user._id,
    username: req.user.username,
    counter: counter._id,
    ...auditService.requestContext(req),
  });

  new ApiResponse(res, 200, 'Counter updated.', { counter });
});

module.exports = { listCounters, createCounter, updateCounter };
