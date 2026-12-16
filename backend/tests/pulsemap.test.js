import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBlastRadius,
  deriveServiceStatusFromIncidents,
} from '../src/utils/blastRadius.js';
import { AppError, errorHandler } from '../src/middleware/errorHandler.js';
import {
  validateIncidentPayload,
  validateServicePayload,
} from '../src/middleware/validate.js';

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('computeBlastRadius identifies direct and transitive downstream services', () => {
  const services = [
    { _id: '1', name: 'postgres-primary', owner: 'Data', environment: 'prod', status: 'down', dependsOn: [] },
    { _id: '2', name: 'auth-service', owner: 'Identity', environment: 'prod', status: 'healthy', dependsOn: ['1'] },
    { _id: '3', name: 'billing-worker', owner: 'Payments', environment: 'prod', status: 'healthy', dependsOn: ['1', '2'] },
    { _id: '4', name: 'api-gateway', owner: 'Edge', environment: 'prod', status: 'healthy', dependsOn: ['2', '3'] },
    { _id: '5', name: 'docs-site', owner: 'DevRel', environment: 'prod', status: 'healthy', dependsOn: [] },
  ];

  const result = computeBlastRadius('1', services);
  assert.ok(result);
  assert.equal(result.rootService.name, 'postgres-primary');
  assert.deepEqual(
    result.directImpacted.map((s) => s.name),
    ['auth-service', 'billing-worker']
  );
  assert.deepEqual(
    result.transitiveImpacted.map((s) => s.name),
    ['api-gateway']
  );
  assert.equal(result.totalImpactedCount, 3);
  assert.equal(result.hasCycle, false);
});

test('computeBlastRadius handles cyclic graphs safely without infinite loops', () => {
  const services = [
    { _id: 'a', name: 'svc-a', owner: 'Team', environment: 'staging', status: 'healthy', dependsOn: ['b'] },
    { _id: 'b', name: 'svc-b', owner: 'Team', environment: 'staging', status: 'healthy', dependsOn: ['a'] },
  ];

  const result = computeBlastRadius('a', services);
  assert.ok(result);
  assert.equal(result.totalImpactedCount, 1);
  assert.equal(result.hasCycle, true);
});

test('computeBlastRadius returns null for missing service ID', () => {
  assert.equal(computeBlastRadius('missing', []), null);
});

test('deriveServiceStatusFromIncidents maps active severities to service health', () => {
  assert.equal(deriveServiceStatusFromIncidents([]), 'healthy');
  assert.equal(
    deriveServiceStatusFromIncidents([{ severity: 'P1', status: 'resolved' }]),
    'healthy'
  );
  assert.equal(
    deriveServiceStatusFromIncidents([{ severity: 'P3', status: 'open' }]),
    'degraded'
  );
  assert.equal(
    deriveServiceStatusFromIncidents([
      { severity: 'P2', status: 'investigating' },
      { severity: 'P1', status: 'open' },
    ]),
    'down'
  );
});

test('errorHandler maps AppError, ValidationError, CastError, and duplicate key 11000', () => {
  const res1 = createMockRes();
  errorHandler(new AppError('Not found', 404), {}, res1, () => {});
  assert.equal(res1.statusCode, 404);
  assert.equal(res1.body.error, 'Not found');

  const res2 = createMockRes();
  errorHandler(
    { name: 'ValidationError', errors: { name: { message: 'Service name is required' } } },
    {},
    res2,
    () => {}
  );
  assert.equal(res2.statusCode, 400);
  assert.equal(res2.body.error, 'Service name is required');

  const res3 = createMockRes();
  errorHandler({ code: 11000, keyPattern: { name: 1 } }, {}, res3, () => {});
  assert.equal(res3.statusCode, 409);
  assert.match(res3.body.error, /name already exists/);

  const res4 = createMockRes();
  errorHandler({ name: 'CastError', path: '_id' }, {}, res4, () => {});
  assert.equal(res4.statusCode, 400);
});

test('validateServicePayload rejects self-dependency and invalid URLs', () => {
  assert.throws(
    () =>
      validateServicePayload(
        {
          name: 'api-gateway',
          owner: 'Platform',
          dependsOn: ['507f1f77bcf86cd799439011'],
        },
        { currentServiceId: '507f1f77bcf86cd799439011' }
      ),
    /cannot depend on itself/
  );

  assert.throws(
    () =>
      validateServicePayload({
        name: 'api-gateway',
        owner: 'Platform',
        repoUrl: 'ftp://invalid.example.com',
      }),
    /http:\/\/ or https:\/\//
  );
});

test('validateIncidentPayload normalizes valid fields and rejects invalid severity', () => {
  const valid = validateIncidentPayload({
    serviceId: '507f1f77bcf86cd799439011',
    title: '  Elevated 5xx error rate  ',
    severity: 'P1',
    summary: '  Upstream timeout  ',
  });
  assert.equal(valid.title, 'Elevated 5xx error rate');
  assert.equal(valid.summary, 'Upstream timeout');
  assert.equal(valid.severity, 'P1');

  assert.throws(
    () =>
      validateIncidentPayload({
        serviceId: '507f1f77bcf86cd799439011',
        title: 'Outage',
        severity: 'P0',
      }),
    /Severity must be one of/
  );
});

