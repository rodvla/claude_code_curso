const testimonials = [
  {
    quote: 'Pasamos de perder leads por tardar en responder a tener un sistema que responde en segundos y agenda reuniones solo. En 60 días duplicamos las reuniones cerradas.',
    name: 'María Soler',
    role: 'CEO, Consultoría Estratégica',
    initials: 'MS',
  },
  {
    quote: 'Automatiza360 nos montó un flujo de captación por WhatsApp que nos ahorra 15 horas semanales al equipo comercial. La inversión se pagó el primer mes.',
    name: 'Javier Ruiz',
    role: 'Founder, Agencia de Marketing',
    initials: 'JR',
  },
  {
    quote: 'Lo que más valoro es que hablan de negocio, no de tecnología. Cada automatización tenía un objetivo claro y un KPI detrás. Cero humo.',
    name: 'Lucía Marín',
    role: 'Directora de Operaciones',
    initials: 'LM',
  },
]

function Testimonials() {
  return (
    <section className="section">
      <div className="container">
        <span className="eyebrow">Clientes</span>
        <h2 className="section-title">Negocios que ya están funcionando en piloto automático.</h2>

        <div className="testimonials-grid">
          {testimonials.map((t, i) => (
            <div key={i} className="testimonial">
              <div className="testimonial-stars">★★★★★</div>
              <p className="testimonial-quote">"{t.quote}"</p>
              <div className="testimonial-author">
                <div className="author-avatar">{t.initials}</div>
                <div>
                  <div className="author-name">{t.name}</div>
                  <div className="author-role">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Testimonials
