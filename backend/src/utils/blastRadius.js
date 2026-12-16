/**
 * Compute direct and transitive downstream services impacted if `targetId` degrades or fails.
 * Handles dependency cycles safely via a visited set.
 *
 * @param {string} targetId
 * @param {Array<{ _id: unknown, name: string, owner?: string, environment?: string, status?: string, dependsOn?: Array<unknown> }>} services
 */
export function computeBlastRadius(targetId, services) {
  const idStr = String(targetId);
  const byId = new Map();
  const reverseAdj = new Map();

  for (const svc of services) {
    const svcId = String(svc._id);
    byId.set(svcId, svc);
    if (!reverseAdj.has(svcId)) {
      reverseAdj.set(svcId, []);
    }
  }

  const rootService = byId.get(idStr) || null;
  if (!rootService) {
    return null;
  }

  for (const svc of services) {
    const dependentId = String(svc._id);
    const deps = Array.isArray(svc.dependsOn) ? svc.dependsOn : [];
    for (const dep of deps) {
      const depId = typeof dep === 'object' && dep !== null && dep._id ? String(dep._id) : String(dep);
      if (reverseAdj.has(depId)) {
        reverseAdj.get(depId).push(dependentId);
      }
    }
  }

  const visited = new Set([idStr]);
  const directImpacted = [];
  const transitiveImpacted = [];
  const queue = [];

  for (const childId of reverseAdj.get(idStr) || []) {
    if (!visited.has(childId)) {
      visited.add(childId);
      directImpacted.push(summarizeService(byId.get(childId), 1));
      queue.push({ id: childId, depth: 1 });
    }
  }

  while (queue.length > 0) {
    const current = queue.shift();
    for (const nextId of reverseAdj.get(current.id) || []) {
      if (!visited.has(nextId)) {
        visited.add(nextId);
        transitiveImpacted.push(summarizeService(byId.get(nextId), current.depth + 1));
        queue.push({ id: nextId, depth: current.depth + 1 });
      }
    }
  }

  const hasCycle = detectCycleFrom(idStr, reverseAdj);

  return {
    rootService: summarizeService(rootService, 0),
    directImpacted,
    transitiveImpacted,
    totalImpactedCount: directImpacted.length + transitiveImpacted.length,
    hasCycle,
  };
}

function detectCycleFrom(startId, adj) {
  const visiting = new Set();
  const visited = new Set();

  function dfs(nodeId) {
    visiting.add(nodeId);
    for (const nextId of adj.get(nodeId) || []) {
      if (visiting.has(nextId)) return true;
      if (!visited.has(nextId) && dfs(nextId)) return true;
    }
    visiting.delete(nodeId);
    visited.add(nodeId);
    return false;
  }

  return dfs(startId);
}

function summarizeService(svc, hopDistance) {
  return {
    _id: String(svc._id),
    name: svc.name,
    owner: svc.owner,
    environment: svc.environment,
    status: svc.status,
    hopDistance,
  };
}

/**
 * Derive a service's health status from its active (non-resolved) incidents.
 *
 * @param {Array<{ severity: string, status: string }>} incidents
 * @returns {'healthy' | 'degraded' | 'down'}
 */
export function deriveServiceStatusFromIncidents(incidents) {
  const active = incidents.filter((inc) => inc.status !== 'resolved');
  if (active.length === 0) {
    return 'healthy';
  }
  if (active.some((inc) => inc.severity === 'P1')) {
    return 'down';
  }
  return 'degraded';
}
