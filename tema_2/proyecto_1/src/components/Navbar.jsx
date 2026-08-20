function Navbar() {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <a href="#" className="logo">
          <span className="logo-mark">A</span>
          <span>Automatiza360</span>
        </a>
        <nav className="nav-links">
          <a href="#beneficios">Beneficios</a>
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#casos">Casos de uso</a>
          <a href="#faq">FAQ</a>
          <a href="#contacto" className="btn btn-primary" style={{ padding: '10px 18px', fontSize: '0.9rem' }}>
            Reserva una llamada
          </a>
        </nav>
      </div>
    </header>
  )
}

export default Navbar
