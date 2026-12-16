import { Router } from 'express';
import { Service, SERVICE_ENVIRONMENTS, SERVICE_STATUSES } from '../models/Service.js';
import { Incident } from '../models/Incident.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  assertValidObjectId,
  asyncHandler,
  validateServicePayload,
} from '../middleware/validate.js';
import { computeBlastRadius } from '../utils/blastRadius.js';

export const servicesRouter = Router();

async function ensureDependenciesExist(dependsOnIds) {
  if (!dependsOnIds || dependsOnIds.length === 0) return;
  const count = await Service.countDocuments({ _id: { $in: dependsOnIds } });
  if (count !== dependsOnIds.length) {
    throw new AppError('One or more referenced dependency services do not exist', 400);
  }
}

servicesRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.environment && SERVICE_ENVIRONMENTS.includes(req.query.environment)) {
      filter.environment = req.query.environment;
    }
    if (req.query.status && SERVICE_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.search && typeof req.query.search === 'string') {
      const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (escaped) {
        filter.$or = [
          { name: { $regex: escaped, $options: 'i' } },
          { owner: { $regex: escaped, $options: 'i' } },
        ];
      }
    }

    const [services, openIncidents] = await Promise.all([
      Service.find(filter)
        .populate('dependsOn', 'name status environment owner')
        .sort({ createdAt: -1 })
        .lean(),
      Incident.aggregate([
        { $match: { status: { $ne: 'resolved' } } },
        { $group: { _id: '$serviceId', count: { $sum: 1 } } },
      ]),
    ]);

    const openCountByService = new Map(
      openIncidents.map((entry) => [String(entry._id), entry.count])
    );

    const enriched = services.map((svc) => ({
      ...svc,
      openIncidentCount: openCountByService.get(String(svc._id)) || 0,
    }));

    res.json({ services: enriched });
  })
);

servicesRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const payload = validateServicePayload(req.body, { partial: false });
    await ensureDependenciesExist(payload.dependsOn);

    const created = await Service.create(payload);
    const populated = await Service.findById(created._id)
      .populate('dependsOn', 'name status environment owner')
      .lean();

    res.status(201).json({ service: { ...populated, openIncidentCount: 0 } });
  })
);

servicesRouter.get(
  '/:id/blast-radius',
  asyncHandler(async (req, res) => {
    assertValidObjectId(req.params.id, 'serviceId');
    const allServices = await Service.find().lean();
    const blastRadius = computeBlastRadius(req.params.id, allServices);

    if (!blastRadius) {
      throw new AppError('Service not found', 404);
    }

    res.json({ blastRadius });
  })
);

servicesRouter.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    assertValidObjectId(req.params.id, 'serviceId');
    const payload = validateServicePayload(req.body, {
      partial: true,
      currentServiceId: req.params.id,
    });
    await ensureDependenciesExist(payload.dependsOn);

    const updated = await Service.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    })
      .populate('dependsOn', 'name status environment owner')
      .lean();

    if (!updated) {
      throw new AppError('Service not found', 404);
    }

    const openIncidentCount = await Incident.countDocuments({
      serviceId: updated._id,
      status: { $ne: 'resolved' },
    });

    res.json({ service: { ...updated, openIncidentCount } });
  })
);

servicesRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    assertValidObjectId(req.params.id, 'serviceId');
    const deleted = await Service.findByIdAndDelete(req.params.id);
    if (!deleted) {
      throw new AppError('Service not found', 404);
    }

    await Promise.all([
      Service.updateMany(
        { dependsOn: deleted._id },
        { $pull: { dependsOn: deleted._id } }
      ),
      Incident.deleteMany({ serviceId: deleted._id }),
    ]);

    res.json({ deletedId: String(deleted._id) });
  })
);
