import { AppError } from './errorHandler.js';
import {
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  SERVICE_ENVIRONMENTS,
  SERVICE_STATUSES,
} from '../constants.js';

const OBJECT_ID_RE = /^[a-fA-F0-9]{24}$/;

/**
 * Wrap an async Express route handler so rejected promises go to errorHandler.
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Assert a valid MongoDB ObjectId string.
 */
export function assertValidObjectId(value, label = 'id') {
  if (typeof value !== 'string' || !OBJECT_ID_RE.test(value)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
}

/**
 * Validate and normalize payload for creating or updating a Service.
 */
export function validateServicePayload(body, { partial = false, currentServiceId = null } = {}) {
  if (!body || typeof body !== 'object') {
    throw new AppError('Request body must be a JSON object', 400);
  }

  const clean = {};

  if (!partial || body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 2 || name.length > 80) {
      throw new AppError('Service name must be between 2 and 80 characters', 400);
    }
    clean.name = name;
  }

  if (!partial || body.owner !== undefined) {
    const owner = typeof body.owner === 'string' ? body.owner.trim() : '';
    if (!owner) {
      throw new AppError('Service owner or team is required', 400);
    }
    clean.owner = owner;
  }

  if (body.environment !== undefined) {
    if (!SERVICE_ENVIRONMENTS.includes(body.environment)) {
      throw new AppError(`Environment must be one of: ${SERVICE_ENVIRONMENTS.join(', ')}`, 400);
    }
    clean.environment = body.environment;
  }

  if (body.status !== undefined) {
    if (!SERVICE_STATUSES.includes(body.status)) {
      throw new AppError(`Status must be one of: ${SERVICE_STATUSES.join(', ')}`, 400);
    }
    clean.status = body.status;
  }

  if (body.repoUrl !== undefined) {
    const repoUrl = typeof body.repoUrl === 'string' ? body.repoUrl.trim() : '';
    if (repoUrl && !/^https?:\/\/.+/i.test(repoUrl)) {
      throw new AppError('repoUrl must start with http:// or https://', 400);
    }
    clean.repoUrl = repoUrl;
  }

  if (body.dependsOn !== undefined) {
    if (!Array.isArray(body.dependsOn)) {
      throw new AppError('dependsOn must be an array of service IDs', 400);
    }
    const deduped = [];
    const seen = new Set();
    for (const depId of body.dependsOn) {
      const depStr = String(depId);
      assertValidObjectId(depStr, 'dependency serviceId');
      if (currentServiceId && depStr === String(currentServiceId)) {
        throw new AppError('A service cannot depend on itself', 400);
      }
      if (!seen.has(depStr)) {
        seen.add(depStr);
        deduped.push(depStr);
      }
    }
    clean.dependsOn = deduped;
  }

  return clean;
}

/**
 * Validate and normalize payload for creating or updating an Incident.
 */
export function validateIncidentPayload(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object') {
    throw new AppError('Request body must be a JSON object', 400);
  }

  const clean = {};

  if (!partial || body.serviceId !== undefined) {
    if (!body.serviceId) {
      throw new AppError('Target serviceId is required', 400);
    }
    assertValidObjectId(String(body.serviceId), 'serviceId');
    clean.serviceId = String(body.serviceId);
  }

  if (!partial || body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 3 || title.length > 140) {
      throw new AppError('Incident title must be between 3 and 140 characters', 400);
    }
    clean.title = title;
  }

  if (body.severity !== undefined) {
    if (!INCIDENT_SEVERITIES.includes(body.severity)) {
      throw new AppError(`Severity must be one of: ${INCIDENT_SEVERITIES.join(', ')}`, 400);
    }
    clean.severity = body.severity;
  }

  if (body.status !== undefined) {
    if (!INCIDENT_STATUSES.includes(body.status)) {
      throw new AppError(`Incident status must be one of: ${INCIDENT_STATUSES.join(', ')}`, 400);
    }
    clean.status = body.status;
  }

  if (body.summary !== undefined) {
    const summary = typeof body.summary === 'string' ? body.summary.trim() : '';
    if (summary.length > 1000) {
      throw new AppError('Summary cannot exceed 1000 characters', 400);
    }
    clean.summary = summary;
  }

  return clean;
}
