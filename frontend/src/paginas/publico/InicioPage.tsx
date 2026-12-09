import { Link } from 'react-router-dom'
import { publico } from '../../services/publico'
import type { CampeonatoResumen, FechaPublica, PosicionCampeonato } from '../../tipos/api'
import { formatearFecha, formatearPuntos } from '../../utils/formato'
import { useDatos } from '../../utils/useDatos'
import { Cargando, Estado, EtiquetaDemo, MensajeError } from '../../componentes/Estado'
import { TablaPosiciones } from '../../componentes/TablaPosiciones'

interface Tablero {
  campeonato: CampeonatoResumen | null
  fechas: FechaPublica[]
  posiciones: PosicionCampeonato[]
}

async function cargarTablero(): Promise<Tablero> {
  const campeonatos = await publico.campeonatos()
  if (campeonatos.length === 0) return { campeonato: null, fechas: [], posiciones: [] }
  const activo = [...campeonatos].sort((a, b) => b.fechasPublicadas - a.fechasPublicadas)[0]
  const [fechas, posiciones] = await Promise.all([publico.fechas(activo.id), publico.posiciones(activo.id)])
  return { campeonato: activo, fechas, posiciones }
}

const funciones = [
  {
    numero: '01',
    titulo: 'Campeonatos y fechas',
    descripcion: 'Organizá temporadas, circuitos, participantes y el calendario de cada competencia.',
  },
  {
    numero: '02',
    titulo: 'Resultados oficiales',
    descripcion: 'Importá resultados de Assetto Corsa, revisá la clasificación y publicá solo cuando esté validada.',
  },
  {
    numero: '03',
    titulo: 'Pilotos y estadísticas',
    descripcion: 'Consultá posiciones, puntos y el historial de participación en una vista pública.',
  },
]

const pasos = [
  { numero: '01', titulo: 'Correr', detalle: 'Assetto Corsa genera el archivo con los datos de la sesión.' },
  { numero: '02', titulo: 'Importar', detalle: 'El organizador carga el resultado en la carrera correspondiente.' },
  { numero: '03', titulo: 'Revisar', detalle: 'Se asocian pilotos, posiciones y puntos oficiales; se aplican sanciones.' },
  { numero: '04', titulo: 'Publicar', detalle: 'Al confirmar, la tabla del campeonato refleja los resultados oficiales.' },
]

export function InicioPage() {
  const tablero = useDatos(cargarTablero, [])
  const servidores = useDatos(publico.servidores, [], 30_000)
  const campeonatos = useDatos(publico.campeonatos, [])
  const pilotos = useDatos(publico.pilotos, [])
  const datos = tablero.datos
  const servidor = servidores.datos?.[0]
  const ultimas = (datos?.fechas ?? []).filter((fecha) => fecha.estado === 'PUBLICADA').slice(-3).reverse()

  return (
    <div className="rm-landing">
      <section className="rm-landing-hero">
        <div className="rm-landing-hero-art" aria-hidden="true">
          <div className="rm-landing-track-line" />
          <div className="rm-landing-checkers" />
        </div>
        <div className="rm-landing-container rm-landing-hero-content">
          <div className="rm-landing-intro">
            <p className="rm-landing-eyebrow"><span /> Plataforma de simracing · Assetto Corsa</p>
            <h1><span>Race</span>Manager</h1>
            <p className="rm-landing-tagline">Tu liga. Tus carreras. Tus datos.</p>
            <p className="rm-landing-lead">
              Gestioná campeonatos, equipos y pilotos. Revisá los resultados antes de publicarlos y seguí cada
              competencia desde un solo lugar.
            </p>
            <div className="rm-landing-actions">
              <Link className="rm-landing-button rm-landing-button-primary" to="/campeonatos">
                Explorar campeonatos <span aria-hidden="true">→</span>
              </Link>
              <Link className="rm-landing-button rm-landing-button-quiet" to="/login">
                Ingresar como organizador
              </Link>
            </div>
            <div className="rm-landing-metrics" aria-label="Resumen de datos actuales">
              <div>
                <strong>{campeonatos.cargando ? '…' : campeonatos.datos?.length ?? '—'}</strong>
                <span>Campeonatos</span>
              </div>
              <div>
                <strong>{pilotos.cargando ? '…' : pilotos.datos?.length ?? '—'}</strong>
                <span>Pilotos registrados</span>
              </div>
              <div>
                <strong>
                  {servidores.cargando ? '…' : servidores.datos?.filter((s) => s.disponibilidad === 'ONLINE').length ?? '—'}
                </strong>
                <span>Servidores online</span>
              </div>
            </div>
          </div>

          <aside className="rm-landing-live" aria-label="Estado del servidor">
            <div className="rm-landing-live-heading">
              <span className="rm-landing-live-indicator" />
              <span>Estado del servidor</span>
              <span className="rm-landing-live-label">LIVE</span>
            </div>
            {servidores.cargando && !servidores.datos ? (
              <Cargando texto="Consultando servidor…" />
            ) : servidor ? (
              <>
                <div className="rm-landing-live-name">{servidor.nombre}</div>
                <div className="rm-landing-live-status"><Estado valor={servidor.disponibilidad} /></div>
                <dl>
                  <div><dt>Circuito</dt><dd>{servidor.circuito || 'Sin datos'}</dd></div>
                  <div><dt>Sesión</dt><dd>{servidor.sesionActual || servidor.modalidad || 'Sin datos'}</dd></div>
                  <div>
                    <dt>Pilotos</dt>
                    <dd>{servidor.pilotosConectados ?? '—'} / {servidor.pilotosMaximos ?? '—'}</dd>
                  </div>
                </dl>
                {servidor.liveTimingUrl && (
                  <a href={servidor.liveTimingUrl} target="_blank" rel="noopener noreferrer">
                    Abrir Live Timing <span aria-hidden="true">↗</span>
                  </a>
                )}
              </>
            ) : (
              <p className="rm-muted mb-0">
                {servidores.error ? 'No se pudo consultar el servidor.' : 'No hay servidores configurados.'}
              </p>
            )}
          </aside>
        </div>
        <a className="rm-landing-scroll" href="#plataforma">Deslizá para conocer la plataforma <span>↓</span></a>
      </section>

      <section className="rm-landing-section" id="plataforma">
        <div className="rm-landing-container">
          <div className="rm-landing-section-heading">
            <p className="rm-landing-eyebrow"><span /> Gestión integral</p>
            <h2>Todo tu campeonato <span>en un solo lugar.</span></h2>
            <p>Herramientas para organizar la competencia y compartir información oficial con pilotos y equipos.</p>
          </div>
          <div className="rm-landing-feature-grid">
            {funciones.map((funcion) => (
              <article className="rm-landing-feature" key={funcion.numero}>
                <span className="rm-landing-feature-number">{funcion.numero}</span>
                <h3>{funcion.titulo}</h3>
                <p>{funcion.descripcion}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="rm-landing-section rm-landing-flow" id="flujo">
        <div className="rm-landing-container">
          <div className="rm-landing-section-heading rm-landing-section-heading-split">
            <div>
              <p className="rm-landing-eyebrow"><span /> Flujo de datos</p>
              <h2>Del simulador <span>a la tabla oficial.</span></h2>
            </div>
            <p>El organizador mantiene el control: verifica los datos, aplica sanciones y asigna los puntos antes de publicar.</p>
          </div>
          <ol className="rm-landing-steps">
            {pasos.map((paso) => (
              <li key={paso.numero}>
                <span>{paso.numero}</span>
                <h3>{paso.titulo}</h3>
                <p>{paso.detalle}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="rm-landing-section" id="datos">
        <div className="rm-landing-container">
          <div className="rm-landing-section-heading rm-landing-section-heading-split">
            <div>
              <p className="rm-landing-eyebrow"><span /> Información pública</p>
              <h2>La competencia, <span>con datos reales.</span></h2>
            </div>
            <p>Consultá campeonatos, resultados publicados y el estado del servidor. Sin estadísticas de muestra.</p>
          </div>

          {tablero.cargando && !datos && <Cargando texto="Cargando datos del campeonato…" />}
          {tablero.error && <MensajeError mensaje={tablero.error} reintentar={tablero.recargar} />}
          {datos && !datos.campeonato && (
            <div className="rm-landing-empty">
              <div>
                <span className="rm-landing-empty-label">RaceManager</span>
                <h3>Tu próximo campeonato empieza acá.</h3>
                <p>No hay campeonatos cargados todavía. Cuando la organización cree uno, sus datos aparecerán en esta sección.</p>
              </div>
              <Link className="rm-landing-button rm-landing-button-outline" to="/campeonatos">
                Ver campeonatos <span aria-hidden="true">→</span>
              </Link>
            </div>
          )}

          {datos?.campeonato && (
            <div className="rm-landing-dashboard">
              <article className="rm-landing-dashboard-main">
                <div className="rm-landing-dashboard-title">
                  <div>
                    <span className="rm-landing-eyebrow"><span /> Campeonato destacado</span>
                    <h3>{datos.campeonato.nombre}<EtiquetaDemo nombre={datos.campeonato.nombre} /></h3>
                    <p>{datos.campeonato.temporada ?? 'Temporada actual'} · {datos.campeonato.fechasPublicadas}/{datos.campeonato.totalFechas} fechas publicadas</p>
                  </div>
                  <Link to={`/campeonatos/${datos.campeonato.id}`} aria-label="Ver campeonato completo">↗</Link>
                </div>
                <TablaPosiciones filas={datos.posiciones} limite={5} />
                <Link className="rm-landing-text-link" to={`/campeonatos/${datos.campeonato.id}`}>
                  Tabla completa <span aria-hidden="true">→</span>
                </Link>
              </article>
              <aside className="rm-landing-dashboard-side">
                <div className="rm-landing-next">
                  <span className="rm-landing-eyebrow"><span /> Próxima fecha</span>
                  {datos.campeonato.proximaFecha ? (
                    <>
                      <h3>{datos.campeonato.proximaFecha.nombre}</h3>
                      <p>{datos.campeonato.proximaFecha.circuito ?? 'Circuito a definir'}</p>
                      <small>{formatearFecha(datos.campeonato.proximaFecha.fechaHora)}</small>
                    </>
                  ) : <p className="rm-muted mb-0">No hay fechas programadas.</p>}
                </div>
                <div className="rm-landing-recent">
                  <span className="rm-landing-eyebrow"><span /> Últimos resultados</span>
                  {ultimas.length ? (
                    <ul>
                      {ultimas.map((fecha) => (
                        <li key={fecha.id}>
                          <Link to={`/carreras/${fecha.id}`}>{fecha.nombre}</Link>
                          <span>{fecha.circuito} · {formatearFecha(fecha.fechaHora)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="rm-muted mb-0">Todavía no hay resultados publicados.</p>}
                </div>
                {datos.posiciones[0] && (
                  <div className="rm-landing-leader">
                    <span>Líder actual</span>
                    <strong>{datos.posiciones[0].piloto}</strong>
                    <b>{formatearPuntos(datos.posiciones[0].puntos)} pts</b>
                  </div>
                )}
              </aside>
            </div>
          )}
        </div>
      </section>

      <section className="rm-landing-manager">
        <div className="rm-landing-container rm-landing-manager-inner">
          <div>
            <p className="rm-landing-eyebrow"><span /> Para organizadores</p>
            <h2>Vos dirigís la carrera.<br /><span>RaceManager ordena los datos.</span></h2>
            <p>Administrá participantes, cargá resultados y publicá la clasificación cuando esté lista.</p>
          </div>
          <div className="rm-landing-manager-cta">
            <Link className="rm-landing-button rm-landing-button-primary" to="/login">
              Ingresar al panel <span aria-hidden="true">→</span>
            </Link>
            <span>Revisión y publicación bajo control de la organización.</span>
          </div>
        </div>
      </section>

      <section className="rm-landing-final">
        <div className="rm-landing-container">
          <p className="rm-landing-eyebrow"><span /> RaceManager · Simracing</p>
          <h2>Convertí cada carrera<br />en <span>información útil.</span></h2>
          <p>Campeonatos, resultados y estadísticas de Assetto Corsa en una plataforma.</p>
          <div className="rm-landing-actions">
            <Link className="rm-landing-button rm-landing-button-primary" to="/campeonatos">Explorar campeonatos <span>→</span></Link>
            <Link className="rm-landing-button rm-landing-button-quiet" to="/pilotos">Ver pilotos</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
