function Hero() {
  return (
    <section className="hero">
      <div className="container hero-inner">
        <div>
          <span className="eyebrow">Automatización + IA para negocios</span>
          <h1>
            Vende más, responde más rápido y <span className="gradient">olvídate de las tareas manuales</span>.
          </h1>
          <p className="hero-sub">
            Implementamos automatizaciones e inteligencia artificial conectadas a tus herramientas (WhatsApp, email, CRM, calendarios) para que tu negocio funcione sin que tengas que empujarlo cada día.
          </p>
          <div className="hero-cta">
            <a href="#contacto" className="btn btn-primary">
              Reserva una llamada <span className="btn-arrow">→</span>
            </a>
            <a href="#como-funciona" className="btn btn-secondary">
              Ver cómo funciona
            </a>
          </div>
          <div className="hero-trust">
            <span>Diagnóstico gratuito</span>
            <span>Sin permanencia</span>
            <span>Resultados en 30 días</span>
          </div>
        </div>

        {/* Dashboard mockup */}
        <div className="dashboard" aria-hidden="true">
          <div className="dashboard-bar">
            <span /><span /><span />
          </div>

          <div className="dashboard-flow">
            <div className="flow-row">
              <div className="flow-icon">📩</div>
              <div className="flow-content">
                <div className="flow-title">Nuevo lead desde formulario</div>
                <div className="flow-meta">Web · hace 2 min</div>
              </div>
              <span className="flow-status">Activo</span>
            </div>

            <div className="flow-arrow" />

            <div className="flow-row">
              <div className="flow-icon">🤖</div>
              <div className="flow-content">
                <div className="flow-title">IA clasifica y responde</div>
                <div className="flow-meta">GPT · alta intención</div>
              </div>
              <span className="flow-status">Procesado</span>
            </div>

            <div className="flow-arrow" />

            <div className="flow-row">
              <div className="flow-icon">💬</div>
              <div className="flow-content">
                <div className="flow-title">Mensaje a WhatsApp</div>
                <div className="flow-meta">Plantilla personalizada</div>
              </div>
              <span className="flow-status">Enviado</span>
            </div>

            <div className="flow-arrow" />

            <div className="flow-row">
              <div className="flow-icon">📅</div>
              <div className="flow-content">
                <div className="flow-title">Reunión agendada</div>
                <div className="flow-meta">Google Calendar</div>
              </div>
              <span className="flow-status">Confirmada</span>
            </div>
          </div>

          <div className="dashboard-stats">
            <div className="dash-stat">
              <div className="dash-stat-value">+38%</div>
              <div className="dash-stat-label">Leads cualificados</div>
            </div>
            <div className="dash-stat">
              <div className="dash-stat-value">12h</div>
              <div className="dash-stat-label">Ahorradas / semana</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero
