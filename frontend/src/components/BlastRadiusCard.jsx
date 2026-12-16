export default function BlastRadiusCard({ blastRadius, loading }) {
  if (loading) {
    return (
      <section className="panel">
        <h2>Blast Radius Inspector</h2>
        <p className="muted">Computing downstream dependency graph…</p>
      </section>
    );
  }

  if (!blastRadius) {
    return (
      <section className="panel">
        <h2>Blast Radius Inspector</h2>
        <p className="muted">
          Select any service and click <strong>Blast Radius</strong> to trace direct and transitive downstream dependencies.
        </p>
      </section>
    );
  }

  const { rootService, directImpacted, transitiveImpacted, totalImpactedCount, hasCycle } = blastRadius;

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>Blast Radius Inspector</h2>
          <p className="muted">
            If <strong>{rootService.name}</strong> fails ({rootService.environment} · owner: {rootService.owner})
          </p>
        </div>
        <span className="badge badge-count">
          {totalImpactedCount} impacted {totalImpactedCount === 1 ? 'service' : 'services'}
        </span>
      </div>

      {hasCycle && (
        <div className="alert alert-warn" role="status">
          Circular dependency detected in graph — traversal safeguarded.
        </div>
      )}

      {totalImpactedCount === 0 ? (
        <p className="muted">No downstream services depend on {rootService.name}.</p>
      ) : (
        <div className="blast-columns">
          <div>
            <h3>Direct Impact (1 hop)</h3>
            {directImpacted.length === 0 ? (
              <p className="muted">None</p>
            ) : (
              <ul className="impact-list">
                {directImpacted.map((svc) => (
                  <li key={svc._id} className="impact-item">
                    <span>{svc.name}</span>
                    <span className={`pill pill-${svc.status}`}>{svc.owner}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3>Transitive Impact (2+ hops)</h3>
            {transitiveImpacted.length === 0 ? (
              <p className="muted">None</p>
            ) : (
              <ul className="impact-list">
                {transitiveImpacted.map((svc) => (
                  <li key={svc._id} className="impact-item">
                    <span>
                      {svc.name} <small className="muted">({svc.hopDistance} hops)</small>
                    </span>
                    <span className={`pill pill-${svc.status}`}>{svc.owner}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
