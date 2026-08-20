const benefits = [
  {
    icon: '⚡',
    title: 'Respuesta instantánea a clientes',
    desc: 'Atención automática 24/7 por WhatsApp, email o chat que filtra, responde y deriva solo lo importante.',
  },
  {
    icon: '🎯',
    title: 'Más leads, mejor cualificados',
    desc: 'Captación automática desde formularios, redes y landings con scoring por IA para priorizar los que compran.',
  },
  {
    icon: '�',
    title: 'Seguimiento comercial que no se olvida',
    desc: 'Secuencias personalizadas, recordatorios automáticos y tareas que se crean solas en tu CRM.',
  },
  {
    icon: '🧠',
    title: 'IA aplicada a tu operativa real',
    desc: 'Agentes de IA que clasifican consultas, redactan respuestas, generan presupuestos y aprenden de tu negocio.',
  },
  {
    icon: '🔗',
    title: 'Tus herramientas conectadas',
    desc: 'Integramos WhatsApp, email, CRM, calendarios, hojas de cálculo y bases de datos en un solo flujo.',
  },
  {
    icon: '📈',
    title: 'Escalar sin contratar más',
    desc: 'Más capacidad operativa con el mismo equipo. Tu negocio crece cuando los sistemas empujan, no las personas.',
  },
]

function Benefits() {
  return (
    <section className="section" id="beneficios">
      <div className="container">
        <span className="eyebrow">Lo que conseguimos</span>
        <h2 className="section-title">Resultados de negocio, no demos tecnológicas.</h2>
        <p className="section-subtitle">
          Cada automatización está pensada para impactar una métrica real: más ventas, menos coste o más velocidad.
        </p>

        <div className="benefits-grid">
          {benefits.map((b, i) => (
            <div key={i} className="benefit">
              <div className="benefit-icon">{b.icon}</div>
              <h3>{b.title}</h3>
              <p>{b.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Benefits
