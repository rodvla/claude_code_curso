const faqs = [
  {
    q: '¿Cuánto tarda una implementación típica?',
    a: 'Depende del alcance, pero las primeras automatizaciones suelen estar activas en 7–14 días. Un sistema completo se implementa en 4–6 semanas.',
  },
  {
    q: '¿Tengo que cambiar mis herramientas actuales?',
    a: 'No. Trabajamos con lo que ya usas: WhatsApp Business, Gmail, HubSpot, Pipedrive, Notion, Airtable, hojas de cálculo, etc. Integramos sin reemplazar.',
  },
  {
    q: '¿Y si mi equipo no sabe de tecnología?',
    a: 'Justo por eso lo hacemos nosotros. Tú defines el resultado de negocio; nosotros lo implementamos, documentamos y dejamos todo listo para tu equipo.',
  },
  {
    q: '¿Qué pasa con la IA? ¿No es muy caro?',
    a: 'No necesitas GPT-4 para todo. Usamos el modelo adecuado para cada tarea, optimizamos prompts y costes. La mayoría de automatizaciones con IA cuestan céntimos por operación.',
  },
  {
    q: '¿Cómo sé si va a funcionar en mi negocio?',
    a: 'Por eso la primera llamada es un diagnóstico gratuito: analizamos tus procesos y te decimos antes de pagar nada si hay retorno real y por dónde empezar.',
  },
  {
    q: '¿Hay permanencia o compromiso largo?',
    a: 'No. Trabajamos por proyectos y por resultados. Si en 30 días no ves impacto, revisamos el plan.',
  },
]

function FAQ() {
  return (
    <section className="section" id="faq">
      <div className="container">
        <span className="eyebrow">Preguntas frecuentes</span>
        <h2 className="section-title">Resolvemos lo que te frena antes de empezar.</h2>

        <div className="faq-list">
          {faqs.map((f, i) => (
            <details key={i} className="faq-item">
              <summary>{f.q}</summary>
              <div className="faq-content">{f.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

export default FAQ
