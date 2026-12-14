import ApiError from './ApiError.js';
import catchAsync from './catchAsync.js';

/**
 * Builds standard list/get/create/update/delete handlers for a Mongoose model.
 * - list supports ?page, ?limit, ?sort, ?search and exact-match filters for
 *   any query param that matches a schema path (e.g. ?status=Active).
 * - create/update automatically stamp createdBy / recordedBy when the model has them.
 */
export const crudHandlers = ({ model, populate = [], searchFields = [], defaultSort = '-createdAt' }) => {
  const label = model.modelName;

  const list = catchAsync(async (req, res) => {
    const filter = {};
    const reserved = new Set(['page', 'limit', 'sort', 'search', 'fields']);
    for (const [key, value] of Object.entries(req.query)) {
      if (reserved.has(key)) continue;
      if (model.schema.path(key)) filter[key] = value;
    }
    if (req.query.search && searchFields.length) {
      const rx = { $regex: String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
      filter.$or = searchFields.map((f) => ({ [f]: rx }));
    }
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const sort = typeof req.query.sort === 'string' && req.query.sort ? req.query.sort : defaultSort;

    const [items, total] = await Promise.all([
      model.find(filter).populate(populate).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      model.countDocuments(filter),
    ]);
    res.json({ success: true, count: items.length, total, page, pages: Math.max(1, Math.ceil(total / limit)), data: items });
  });

  const getOne = catchAsync(async (req, res) => {
    const doc = await model.findById(req.params.id).populate(populate);
    if (!doc) throw new ApiError(404, `${label} not found`);
    res.json({ success: true, data: doc });
  });

  const create = catchAsync(async (req, res) => {
    const body = { ...req.body };
    if (model.schema.path('createdBy') && !body.createdBy) body.createdBy = req.user.id;
    if (model.schema.path('recordedBy') && !body.recordedBy) body.recordedBy = req.user.id;
    const doc = await model.create(body);
    res.status(201).json({ success: true, data: await doc.populate(populate) });
  });

  const update = catchAsync(async (req, res) => {
    const doc = await model
      .findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate(populate);
    if (!doc) throw new ApiError(404, `${label} not found`);
    res.json({ success: true, data: doc });
  });

  const remove = catchAsync(async (req, res) => {
    const doc = await model.findByIdAndDelete(req.params.id);
    if (!doc) throw new ApiError(404, `${label} not found`);
    res.json({ success: true, message: `${label} deleted` });
  });

  return { list, getOne, create, update, remove };
};
