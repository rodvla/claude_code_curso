const metrics = [
  { value: '+38%', label: 'Aumento medio en leads cualificados' },
  { value: '12h', label: 'Ahorradas por equipo cada semana' },
  { value: '3 min', label: 'Tiempo medio de primera respuesta' },
  { value: '+60', label: 'Automatizaciones implementadas' },
]

function Metrics() {
  return (
    <section className="metrics">
      <div className="container">
        <div className="metrics-grid">
          {metrics.map((m, i) => (
            <div key={i} className="metric">
              <div className="metric-value">{m.value}</div>
              <div className="metric-label">{m.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Metrics
