const steps = [
  {
    num: '01',
    title: 'Diagnóstico gratuito',
    desc: 'Analizamos tus procesos actuales, detectamos cuellos de botella y mapeamos oportunidades concretas de automatización e IA.',
  },
  {
    num: '02',
    title: 'Implementación a medida',
    desc: 'Diseñamos e integramos los flujos en tus herramientas reales. Sin plantillas genéricas: cada pieza se adapta a tu negocio.',
  },
  {
    num: '03',
    title: 'Medición y optimización',
    desc: 'Monitorizamos resultados, ajustamos lo que no performa y escalamos lo que funciona. Tú ves el impacto desde el primer mes.',
  },
]

function HowItWorks() {
  return (
    <section className="section" id="como-funciona">
      <div className="container">
        <span className="eyebrow">Cómo funciona</span>
        <h2 className="section-title">De procesos manuales a un negocio que funciona en piloto automático.</h2>
        <p className="section-subtitle">
          Tres pasos. Sin tecnicismos. Empezamos por lo que más impacta y vamos escalando contigo.
        </p>

        <div className="steps">
          {steps.map((s, i) => (
            <div key={i} className="step">
              <div className="step-num">{s.num}</div>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default HowItWorks
