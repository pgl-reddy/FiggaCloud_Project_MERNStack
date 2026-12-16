import { Router } from 'express';
import { Service } from '../models/Service.js';
import { Incident } from '../models/Incident.js';
import { asyncHandler } from '../middleware/validate.js';
import { deriveServiceStatusFromIncidents } from '../utils/blastRadius.js';

export const seedRouter = Router();

/**
 * Populate a sample microservice topology and incident when the registry is empty.
 */
seedRouter.post(
  '/',
  asyncHandler(async (_req, res) => {
    const existingCount = await Service.countDocuments();
    if (existingCount > 0) {
      return res.json({
        seeded: false,
        message: 'Sample topology skipped because services already exist.',
      });
    }

    const db = await Service.create({
      name: 'postgres-primary',
      owner: 'Data Platform',
      environment: 'prod',
      status: 'healthy',
      repoUrl: 'https://github.com/example/postgres-infra',
    });

    const redis = await Service.create({
      name: 'redis-session-store',
      owner: 'Core Infra',
      environment: 'prod',
      status: 'healthy',
      repoUrl: 'https://github.com/example/redis-cluster',
    });

    const auth = await Service.create({
      name: 'auth-service',
      owner: 'Identity Team',
      environment: 'prod',
      status: 'healthy',
      repoUrl: 'https://github.com/example/auth-service',
      dependsOn: [db._id, redis._id],
    });

    const billing = await Service.create({
      name: 'billing-worker',
      owner: 'Payments Team',
      environment: 'prod',
      status: 'healthy',
      repoUrl: 'https://github.com/example/billing-worker',
      dependsOn: [db._id, auth._id],
    });

    const gateway = await Service.create({
      name: 'api-gateway',
      owner: 'Platform Edge',
      environment: 'prod',
      status: 'healthy',
      repoUrl: 'https://github.com/example/api-gateway',
      dependsOn: [auth._id, billing._id],
    });

    const inc = await Incident.create({
      serviceId: db._id,
      title: 'Connection pool saturation on primary cluster',
      severity: 'P1',
      status: 'investigating',
      summary: 'High read-replica lag triggered connection exhaustion in prod-ap-south-1.',
    });

    const nextStatus = deriveServiceStatusFromIncidents([inc]);
    await Service.findByIdAndUpdate(db._id, { status: nextStatus });

    return res.status(201).json({
      seeded: true,
      servicesCreated: 5,
      incidentsCreated: 1,
      message: `Loaded 5 interconnected services (including ${gateway.name}) and 1 active P1 incident.`,
    });
  })
);
