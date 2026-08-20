const problems = [
  {
    title: 'Pierdes leads por tardar en responder',
    desc: 'El 80% de los clientes contactan a la competencia si no reciben respuesta en los primeros 5 minutos.',
  },
  {
    title: 'Tu equipo repite tareas todos los días',
    desc: 'Copiar datos, mandar emails, mover fichas del CRM… Horas que se podrían dedicar a vender.',
  },
  {
    title: 'No tienes visibilidad de tu pipeline',
    desc: 'Sin seguimiento comercial real, los negocios dependen de la memoria y la buena voluntad del equipo.',
  },
  {
    title: 'Tus herramientas no se hablan entre sí',
    desc: 'WhatsApp, email, CRM, formularios… funcionan como silos aislados que nadie conecta.',
  },
  {
    title: 'Contratar más gente no escala',
    desc: 'Sumar personal no resuelve procesos rotos; solo encarece el coste y ralentiza la operación.',
  },
  {
    title: 'Cada nuevo cliente es un caos operativo',
    desc: 'Onboarding manual, presupuestos a mano, recordatorios olvidados… y todo depende de ti.',
  },
]

function Problems() {
  return (
    <section className="section">
      <div className="container">
        <span className="eyebrow">El problema</span>
        <h2 className="section-title">Si esto te suena familiar, no es falta de esfuerzo. Es falta de sistema.</h2>
        <p className="section-subtitle">
          La mayoría de pymes no tienen un problema de ventas. Tienen un problema de procesos.
        </p>

        <div className="problems-grid">
          {problems.map((p, i) => (
            <div key={i} className="problem">
              <div className="problem-x">×</div>
              <div>
                <h4>{p.title}</h4>
                <p>{p.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Problems
