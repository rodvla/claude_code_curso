const usecases = [
  {
    icon: '📥',
    title: 'Captación automática de leads',
    desc: 'Formularios web, landings y redes enviando datos limpios a tu CRM, con respuesta inmediata al cliente.',
  },
  {
    icon: '💬',
    title: 'Seguimiento por WhatsApp y email',
    desc: 'Secuencias personalizadas que se ajustan al comportamiento real de cada lead, sin que nadie tenga que recordarlas.',
  },
  {
    icon: '📅',
    title: 'Agendado automático de reuniones',
    desc: 'Calendarios sincronizados, confirmaciones, recordatorios y reagendado sin intervención humana.',
  },
  {
    icon: '🤖',
    title: 'Clasificación de leads con IA',
    desc: 'Agentes que leen la consulta, valoran intención, responden dudas frecuentes y derivan solo lo prioritario.',
  },
  {
    icon: '🛎️',
    title: 'Atención al cliente automatizada',
    desc: 'Respuestas 24/7 a preguntas frecuentes, con escalado inteligente a tu equipo cuando hace falta.',
  },
  {
    icon: '💸',
    title: 'Presupuestos y recordatorios',
    desc: 'Generación de propuestas, envío automático y seguimiento de cobros sin perseguir a nadie.',
  },
  {
    icon: '🔄',
    title: 'CRM siempre sincronizado',
    desc: 'Datos consistentes entre tu CRM, email, calendarios y herramientas internas. Una sola fuente de verdad.',
  },
  {
    icon: '📊',
    title: 'Reportes y dashboards en vivo',
    desc: 'Visión clara del pipeline, conversion rate y tareas pendientes, actualizada en tiempo real.',
  },
]

function UseCases() {
  return (
    <section className="section" id="casos">
      <div className="container">
        <span className="eyebrow">Casos de uso</span>
        <h2 className="section-title">Automatizaciones concretas. Impacto medible.</h2>
        <p className="section-subtitle">
          Estos son algunos de los flujos que implementamos para nuestros clientes. Cada uno adaptado a su operativa real.
        </p>

        <div className="usecases-grid">
          {usecases.map((u, i) => (
            <div key={i} className="usecase">
              <div className="usecase-icon">{u.icon}</div>
              <div>
                <h3>{u.title}</h3>
                <p>{u.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default UseCases
