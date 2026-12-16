import { useState } from 'react';

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export default function IncidentPanel({
  services,
  incidents,
  onCreateIncident,
  onUpdateIncidentStatus,
  onDeleteIncident,
}) {
  const [serviceId, setServiceId] = useState('');
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState('P1');
  const [summary, setSummary] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const effectiveServiceId = serviceId || services[0]?._id || '';

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    if (!effectiveServiceId) {
      setFormError('Register a service first before logging an incident.');
      return;
    }
    if (title.trim().length < 3) {
      setFormError('Incident title must be at least 3 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateIncident({
        serviceId: effectiveServiceId,
        title: title.trim(),
        severity,
        summary: summary.trim(),
      });
      setTitle('');
      setSummary('');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const visibleIncidents = incidents.filter((inc) => {
    if (statusFilter === 'active') return inc.status !== 'resolved';
    if (statusFilter === 'resolved') return inc.status === 'resolved';
    return true;
  });

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>Incident Log</h2>
          <p className="muted">Opening or resolving incidents syncs service health automatically.</p>
        </div>
        <select
          aria-label="Filter incidents"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Incidents</option>
          <option value="active">Active Only</option>
          <option value="resolved">Resolved Only</option>
        </select>
      </div>

      <form className="card-form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="alert alert-error" role="alert">
            {formError}
          </div>
        )}
        <div className="form-grid">
          <label>
            Impacted Service *
            <select
              value={effectiveServiceId}
              onChange={(e) => setServiceId(e.target.value)}
              disabled={services.length === 0}
            >
              {services.length === 0 ? (
                <option value="">No services registered</option>
              ) : (
                services.map((svc) => (
                  <option key={svc._id} value={svc._id}>
                    {svc.name} ({svc.environment})
                  </option>
                ))
              )}
            </select>
          </label>
          <label>
            Severity
            <select value={severity} onChange={(e) => setSeverity(e.target.value)}>
              <option value="P1">P1 — Critical (Down)</option>
              <option value="P2">P2 — High (Degraded)</option>
              <option value="P3">P3 — Minor (Degraded)</option>
            </select>
          </label>
          <label className="span-2">
            Incident Title *
            <input
              type="text"
              placeholder="e.g. 502 spike on auth-service token validation"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </label>
          <label className="span-2">
            Summary / Notes
            <input
              type="text"
              placeholder="Optional context, error message, or mitigation steps"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </label>
        </div>
        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || services.length === 0}
          >
            {submitting ? 'Logging…' : 'Log Incident'}
          </button>
        </div>
      </form>

      {visibleIncidents.length === 0 ? (
        <div className="empty-state">
          <p className="muted">No incidents in this view.</p>
        </div>
      ) : (
        <ul className="incident-list">
          {visibleIncidents.map((inc) => (
            <li key={inc._id} className="incident-card">
              <div className="incident-top">
                <div className="incident-badges">
                  <span className={`pill pill-${inc.severity}`}>{inc.severity}</span>
                  <span className={`pill pill-inc-${inc.status}`}>{inc.status}</span>
                  <strong>{inc.serviceId?.name || 'Unknown service'}</strong>
                </div>
                <span className="muted small">
                  {dateFormatter.format(new Date(inc.createdAt))}
                </span>
              </div>
              <p className="incident-title">{inc.title}</p>
              {inc.summary && <p className="muted small">{inc.summary}</p>}
              <div className="incident-actions">
                {inc.status === 'open' && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onUpdateIncidentStatus(inc._id, 'investigating')}
                  >
                    Mark Investigating
                  </button>
                )}
                {inc.status !== 'resolved' && (
                  <button
                    type="button"
                    className="btn btn-sm btn-success"
                    onClick={() => onUpdateIncidentStatus(inc._id, 'resolved')}
                  >
                    Resolve
                  </button>
                )}
                {inc.status === 'resolved' && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onUpdateIncidentStatus(inc._id, 'open')}
                  >
                    Reopen
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => onDeleteIncident(inc._id)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
