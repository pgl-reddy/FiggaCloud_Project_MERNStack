export default function KpiBar({ services, incidents }) {
  const totalServices = services.length;
  const healthyCount = services.filter((s) => s.status === 'healthy').length;
  const impactedCount = services.filter((s) => s.status !== 'healthy').length;
  const activeIncidents = incidents.filter((i) => i.status !== 'resolved').length;

  const cards = [
    { label: 'Total Services', value: totalServices, tone: 'neutral' },
    { label: 'Healthy', value: healthyCount, tone: 'healthy' },
    { label: 'Degraded / Down', value: impactedCount, tone: impactedCount > 0 ? 'danger' : 'neutral' },
    { label: 'Active Incidents', value: activeIncidents, tone: activeIncidents > 0 ? 'warn' : 'neutral' },
  ];

  return (
    <section className="kpi-grid" aria-label="System health summary">
      {cards.map((card) => (
        <article key={card.label} className={`kpi-card tone-${card.tone}`}>
          <span className="kpi-label">{card.label}</span>
          <strong className="kpi-value">{card.value}</strong>
        </article>
      ))}
    </section>
  );
}
