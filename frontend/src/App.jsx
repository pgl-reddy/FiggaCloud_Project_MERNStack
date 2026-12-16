import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import KpiBar from './components/KpiBar.jsx';
import ServicePanel from './components/ServicePanel.jsx';
import BlastRadiusCard from './components/BlastRadiusCard.jsx';
import IncidentPanel from './components/IncidentPanel.jsx';

export default function App() {
  const [services, setServices] = useState([]);
  const [allServices, setAllServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [filters, setFilters] = useState({ environment: '', status: '', search: '' });
  const [selectedServiceId, setSelectedServiceId] = useState(null);
  const [blastRadius, setBlastRadius] = useState(null);
  const [blastLoading, setBlastLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState({ type: '', text: '' });

  const refreshData = useCallback(async (activeFilters = filters) => {
    const [filteredSvcRes, allSvcRes, incRes] = await Promise.all([
      api.getServices(activeFilters),
      api.getServices(),
      api.getIncidents(),
    ]);
    setServices(filteredSvcRes.services);
    setAllServices(allSvcRes.services);
    setIncidents(incRes.incidents);
  }, [filters]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await refreshData(filters);
      } catch (err) {
        if (active) {
          setBanner({ type: 'error', text: err.message });
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [filters, refreshData]);

  async function handleInspectBlastRadius(serviceId) {
    setSelectedServiceId(serviceId);
    setBlastLoading(true);
    try {
      const res = await api.getBlastRadius(serviceId);
      setBlastRadius(res.blastRadius);
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setBlastLoading(false);
    }
  }

  async function handleCreateService(payload) {
    await api.createService(payload);
    setBanner({ type: 'success', text: `Service "${payload.name}" registered.` });
    await refreshData();
  }

  async function handleDeleteService(svc) {
    if (!window.confirm(`Delete "${svc.name}" and its incidents?`)) return;
    try {
      await api.deleteService(svc._id);
      if (selectedServiceId === svc._id) {
        setSelectedServiceId(null);
        setBlastRadius(null);
      }
      setBanner({ type: 'success', text: `Deleted service "${svc.name}".` });
      await refreshData();
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  }

  async function handleCreateIncident(payload) {
    await api.createIncident(payload);
    setBanner({ type: 'success', text: 'Incident logged and service status updated.' });
    await refreshData();
    if (selectedServiceId) {
      await handleInspectBlastRadius(selectedServiceId);
    }
  }

  async function handleUpdateIncidentStatus(id, status) {
    try {
      await api.updateIncident(id, { status });
      setBanner({ type: 'success', text: `Incident marked as ${status}.` });
      await refreshData();
      if (selectedServiceId) {
        await handleInspectBlastRadius(selectedServiceId);
      }
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  }

  async function handleDeleteIncident(id) {
    try {
      await api.deleteIncident(id);
      setBanner({ type: 'success', text: 'Incident deleted.' });
      await refreshData();
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  }

  async function handleSeed() {
    try {
      const res = await api.seedSampleData();
      setBanner({ type: res.seeded ? 'success' : 'warn', text: res.message });
      await refreshData();
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h1>PulseMap</h1>
          <p className="muted">Microservice Ownership, Blast Radius &amp; Incident Context</p>
        </div>
        <div className="topbar-actions">
          {allServices.length === 0 && (
            <button type="button" className="btn btn-secondary" onClick={handleSeed}>
              Load Sample Cloud Topology
            </button>
          )}
          <button
            type="button"
            className="btn"
            onClick={() => refreshData().catch((err) => setBanner({ type: 'error', text: err.message }))}
          >
            Refresh
          </button>
        </div>
      </header>

      {banner.text && (
        <div className={`alert alert-${banner.type}`} role="status">
          <span>{banner.text}</span>
          <button
            type="button"
            className="alert-close"
            aria-label="Dismiss message"
            onClick={() => setBanner({ type: '', text: '' })}
          >
            ×
          </button>
        </div>
      )}

      <KpiBar services={allServices} incidents={incidents} />

      {loading ? (
        <section className="panel">
          <p className="muted">Loading topology and incidents…</p>
        </section>
      ) : (
        <main className="main-grid">
          <div className="left-col">
            <ServicePanel
              services={services}
              allServices={allServices}
              filters={filters}
              onFilterChange={setFilters}
              onCreateService={handleCreateService}
              onDeleteService={handleDeleteService}
              onInspectBlastRadius={handleInspectBlastRadius}
              selectedServiceId={selectedServiceId}
            />
            <BlastRadiusCard blastRadius={blastRadius} loading={blastLoading} />
          </div>
          <div className="right-col">
            <IncidentPanel
              services={allServices}
              incidents={incidents}
              onCreateIncident={handleCreateIncident}
              onUpdateIncidentStatus={handleUpdateIncidentStatus}
              onDeleteIncident={handleDeleteIncident}
            />
          </div>
        </main>
      )}
    </div>
  );
}
