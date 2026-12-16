import { useState } from 'react';

const INITIAL_FORM = {
  name: '',
  owner: '',
  environment: 'prod',
  repoUrl: '',
  dependsOn: [],
};

export default function ServicePanel({
  services,
  allServices,
  filters,
  onFilterChange,
  onCreateService,
  onDeleteService,
  onInspectBlastRadius,
  selectedServiceId,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  function toggleDependency(depId) {
    setForm((prev) => {
      const exists = prev.dependsOn.includes(depId);
      return {
        ...prev,
        dependsOn: exists
          ? prev.dependsOn.filter((id) => id !== depId)
          : [...prev.dependsOn, depId],
      };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    if (form.name.trim().length < 2) {
      setFormError('Service name must be at least 2 characters.');
      return;
    }
    if (!form.owner.trim()) {
      setFormError('Owner or team name is required.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateService({
        name: form.name.trim(),
        owner: form.owner.trim(),
        environment: form.environment,
        repoUrl: form.repoUrl.trim(),
        dependsOn: form.dependsOn,
      });
      setForm(INITIAL_FORM);
      setShowForm(false);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>Microservice Registry</h2>
          <p className="muted">Track ownership, dependencies, and real-time service health.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? 'Close Form' : '+ Register Service'}
        </button>
      </div>

      {showForm && (
        <form className="card-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className="alert alert-error" role="alert">
              {formError}
            </div>
          )}
          <div className="form-grid">
            <label>
              Service Name *
              <input
                type="text"
                placeholder="e.g. auth-service"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </label>
            <label>
              Owner / Team *
              <input
                type="text"
                placeholder="e.g. Identity Platform"
                value={form.owner}
                onChange={(e) => setForm({ ...form, owner: e.target.value })}
                required
              />
            </label>
            <label>
              Environment
              <select
                value={form.environment}
                onChange={(e) => setForm({ ...form, environment: e.target.value })}
              >
                <option value="prod">prod</option>
                <option value="staging">staging</option>
                <option value="dev">dev</option>
              </select>
            </label>
            <label>
              Repository URL (optional)
              <input
                type="url"
                placeholder="https://github.com/org/repo"
                value={form.repoUrl}
                onChange={(e) => setForm({ ...form, repoUrl: e.target.value })}
              />
            </label>
          </div>

          {allServices.length > 0 && (
            <fieldset className="dep-fieldset">
              <legend>Depends On (Upstream Services)</legend>
              <div className="dep-chips">
                {allServices.map((svc) => (
                  <label key={svc._id} className="dep-chip">
                    <input
                      type="checkbox"
                      checked={form.dependsOn.includes(svc._id)}
                      onChange={() => toggleDependency(svc._id)}
                    />
                    <span>{svc.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving…' : 'Save Service'}
            </button>
          </div>
        </form>
      )}

      <div className="toolbar">
        <input
          type="search"
          aria-label="Search services"
          placeholder="Search by service or owner…"
          value={filters.search}
          onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
        />
        <select
          aria-label="Filter by environment"
          value={filters.environment}
          onChange={(e) => onFilterChange({ ...filters, environment: e.target.value })}
        >
          <option value="">All Environments</option>
          <option value="prod">prod</option>
          <option value="staging">staging</option>
          <option value="dev">dev</option>
        </select>
        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => onFilterChange({ ...filters, status: e.target.value })}
        >
          <option value="">All Statuses</option>
          <option value="healthy">healthy</option>
          <option value="degraded">degraded</option>
          <option value="down">down</option>
        </select>
      </div>

      {services.length === 0 ? (
        <div className="empty-state">
          <p className="muted">No services match your filters yet. Register a service or load the sample topology above.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th>Owner</th>
                <th>Env</th>
                <th>Status</th>
                <th>Depends On</th>
                <th>Open Inc.</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {services.map((svc) => (
                <tr
                  key={svc._id}
                  className={selectedServiceId === svc._id ? 'row-selected' : ''}
                >
                  <td>
                    <div className="svc-name">{svc.name}</div>
                    {svc.repoUrl && (
                      <a
                        className="repo-link"
                        href={svc.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        repo ↗
                      </a>
                    )}
                  </td>
                  <td>{svc.owner}</td>
                  <td>
                    <span className="badge">{svc.environment}</span>
                  </td>
                  <td>
                    <span className={`pill pill-${svc.status}`}>{svc.status}</span>
                  </td>
                  <td>
                    {svc.dependsOn?.length > 0 ? (
                      <div className="dep-tags">
                        {svc.dependsOn.map((dep) => (
                          <span key={dep._id} className="tag">
                            {dep.name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td>{svc.openIncidentCount || 0}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onInspectBlastRadius(svc._id)}
                      >
                        Blast Radius
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => onDeleteService(svc)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
