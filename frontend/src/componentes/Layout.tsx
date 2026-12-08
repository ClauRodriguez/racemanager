import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { obtenerSesion } from '../services/sesion'

export function Layout() {
  const [abierto, setAbierto] = useState(false)
  const ubicacion = useLocation()
  const sesion = obtenerSesion()
  const enInicio = ubicacion.pathname === '/'
  const cerrar = () => setAbierto(false)

  return (
    <>
      <header className={`rm-header${enInicio ? ' rm-header-landing' : ''}`}>
        <div className="container rm-header-inner">
          <Link to="/" className="rm-brand" onClick={cerrar}>
            <span>RACE</span>MANAGER
          </Link>
          <button type="button" className="rm-menu-btn" aria-label="Abrir menú" aria-expanded={abierto}
            onClick={() => setAbierto((a) => !a)}>
            ☰
          </button>
          <nav className={`rm-nav ${abierto ? 'abierto' : ''}`} key={ubicacion.pathname} aria-label="Principal">
            {enInicio ? (
              <>
                <a href="#plataforma" onClick={cerrar}>Plataforma</a>
                <a href="#flujo" onClick={cerrar}>Cómo funciona</a>
                <a href="#datos" onClick={cerrar}>Datos</a>
                <NavLink to="/campeonatos" onClick={cerrar}>Campeonatos</NavLink>
                <NavLink to="/servidores" onClick={cerrar}>Servidores</NavLink>
              </>
            ) : (
              <>
                <NavLink to="/" end onClick={cerrar}>Inicio</NavLink>
                <NavLink to="/campeonatos" onClick={cerrar}>Campeonato</NavLink>
                <NavLink to="/pilotos" onClick={cerrar}>Pilotos</NavLink>
                <NavLink to="/servidores" onClick={cerrar}>Servidores</NavLink>
              </>
            )}
            <NavLink to={sesion ? '/admin' : '/login'} onClick={cerrar}>{sesion ? 'Admin' : 'Ingresar'}</NavLink>
          </nav>
        </div>
      </header>
      <main className={`rm-main${enInicio ? ' rm-main-landing' : ''}`}>
        <div className={enInicio ? 'container-fluid p-0' : 'container'}>
          <Outlet />
        </div>
      </main>
      <footer className={`rm-footer${enInicio ? ' rm-footer-landing' : ''}`}>
        <div className="container d-flex flex-wrap justify-content-between gap-2">
          <span>RaceManager · Trabajo Final TUPaD — UTN</span>
          <span>Resultados oficiales publicados por la organización.</span>
        </div>
      </footer>
    </>
  )
}
