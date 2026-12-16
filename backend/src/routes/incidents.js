import { Router } from 'express';
import { Incident, INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  assertValidObjectId,
  asyncHandler,
  validateIncidentPayload,
} from '../middleware/validate.js';
import { deriveServiceStatusFromIncidents } from '../utils/blastRadius.js';

export const incidentsRouter = Router();

async function syncServiceHealth(serviceId) {
  const incidents = await Incident.find({ serviceId }).select('severity status').lean();
  const nextStatus = deriveServiceStatusFromIncidents(incidents);
  await Service.findByIdAndUpdate(serviceId, { status: nextStatus });
  return nextStatus;
}

incidentsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.status && INCIDENT_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.severity && INCIDENT_SEVERITIES.includes(req.query.severity)) {
      filter.severity = req.query.severity;
    }
    if (req.query.serviceId) {
      assertValidObjectId(String(req.query.serviceId), 'serviceId');
      filter.serviceId = req.query.serviceId;
    }

    const incidents = await Incident.find(filter)
      .populate('serviceId', 'name owner environment status')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ incidents });
  })
);

incidentsRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const payload = validateIncidentPayload(req.body, { partial: false });
    const targetService = await Service.findById(payload.serviceId);
    if (!targetService) {
      throw new AppError('Referenced service does not exist', 404);
    }

    if (payload.status === 'resolved') {
      payload.resolvedAt = new Date();
    }

    const created = await Incident.create(payload);
    const serviceStatus = await syncServiceHealth(targetService._id);
    const populated = await Incident.findById(created._id)
      .populate('serviceId', 'name owner environment status')
      .lean();

    res.status(201).json({ incident: populated, serviceStatus });
  })
);

incidentsRouter.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    assertValidObjectId(req.params.id, 'incidentId');
    const payload = validateIncidentPayload(req.body, { partial: true });

    const existing = await Incident.findById(req.params.id);
    if (!existing) {
      throw new AppError('Incident not found', 404);
    }

    if (payload.status === 'resolved' && existing.status !== 'resolved') {
      payload.resolvedAt = new Date();
    } else if (payload.status && payload.status !== 'resolved') {
      payload.resolvedAt = null;
    }

    Object.assign(existing, payload);
    await existing.save();

    const serviceStatus = await syncServiceHealth(existing.serviceId);
    const populated = await Incident.findById(existing._id)
      .populate('serviceId', 'name owner environment status')
      .lean();

    res.json({ incident: populated, serviceStatus });
  })
);

incidentsRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    assertValidObjectId(req.params.id, 'incidentId');
    const deleted = await Incident.findByIdAndDelete(req.params.id);
    if (!deleted) {
      throw new AppError('Incident not found', 404);
    }

    const serviceStatus = await syncServiceHealth(deleted.serviceId);
    res.json({ deletedId: String(deleted._id), serviceStatus });
  })
);
