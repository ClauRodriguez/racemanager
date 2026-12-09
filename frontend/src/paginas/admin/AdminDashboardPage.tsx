import { Link } from 'react-router-dom'
import { Cargando, Estado, MensajeError } from '../../componentes/Estado'
import { admin } from '../../services/admin'
import { obtenerSesion } from '../../services/sesion'
import type { CarreraResumen, Circuito, Equipo, Liga, PilotoGestion } from '../../tipos/api'
import { formatearFecha } from '../../utils/formato'
import { useDatos } from '../../utils/useDatos'

interface CarreraControl extends CarreraResumen {
  ligaId: number
  ligaNombre: string
}

interface PilotoControl extends PilotoGestion {
  ligaId: number
  ligaNombre: string
}

interface EquipoControl extends Equipo {
  ligaId: number
  ligaNombre: string
}

interface DatosControl {
  ligas: Liga[]
  carreras: CarreraControl[]
  pilotos: PilotoControl[]
  equipos: EquipoControl[]
  circuitos: Circuito[]
}

async function cargarControl(): Promise<DatosControl> {
  const [ligas, circuitos] = await Promise.all([admin.ligas(), admin.circuitos()])
  const porLiga = await Promise.all(ligas.map(async (liga) => {
    const [carreras, pilotos, equipos] = await Promise.all([
      admin.carreras(liga.id),
      admin.pilotos(liga.id),
      admin.equipos(liga.id),
    ])
    return {
      carreras: carreras.map((carrera) => ({ ...carrera, ligaId: liga.id, ligaNombre: liga.nombre })),
      pilotos: pilotos.map((piloto) => ({ ...piloto, ligaId: liga.id, ligaNombre: liga.nombre })),
      equipos: equipos.map((equipo) => ({ ...equipo, ligaId: liga.id, ligaNombre: liga.nombre })),
    }
  }))

  return {
    ligas,
    circuitos,
    carreras: porLiga.flatMap((datos) => datos.carreras),
    pilotos: porLiga.flatMap((datos) => datos.pilotos),
    equipos: porLiga.flatMap((datos) => datos.equipos),
  }
}

type IconoControlNombre = 'campeonato' | 'carrera' | 'piloto' | 'equipo' | 'circuito' | 'calendario'

const iconos: Record<IconoControlNombre, string[]> = {
  campeonato: ['M8 3h8v3h3v3a5 5 0 0 1-5 5h-1v2h4v3H7v-3h4v-2h-1a5 5 0 0 1-5-5V6h3V3Zm0 6a2 2 0 0 0 2 2h1V9H8Zm8 0v2h1a2 2 0 0 0 2-2h-3Z'],
  carrera: ['M6 3v18', 'M6 4h11l-2 3 2 3H6'],
  piloto: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M4 21a8 8 0 0 1 16 0'],
  equipo: ['M5 8h14l2 4v6H3v-6l2-4Z', 'M7 8l1-3h8l1 3', 'M6 14h.01M18 14h.01M3 12h18'],
  circuito: ['M5 5h.01M19 5h.01M19 19h.01M5 19h.01', 'M5 5c0 8 14 3 14 14', 'M19 5c0 8-14 3-14 14'],
  calendario: ['M4 5h16v16H4z', 'M8 3v4M16 3v4M4 10h16', 'M8 14h2M14 14h2M8 17h2'],
}

function IconoControl({ nombre }: { nombre: IconoControlNombre }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {iconos[nombre].map((path) => <path key={path} d={path} />)}
    </svg>
  )
}

export function AdminDashboardPage() {
  const datos = useDatos(cargarControl, [])
  const sesion = obtenerSesion()
  const panel = datos.datos
  const proximas = (panel?.carreras ?? [])
    .filter((carrera) => carrera.estado !== 'CANCELADA' && new Date(carrera.fechaHora).getTime() >= Date.now())
    .sort((a, b) => a.fechaHora.localeCompare(b.fechaHora))
    .slice(0, 5)

  const metricas: { codigo: string; nombre: string; valor: number | string; icono: IconoControlNombre }[] = [
    { codigo: 'S/01', nombre: 'Campeonatos', valor: panel?.ligas.length ?? '—', icono: 'campeonato' },
    { codigo: 'S/02', nombre: 'Carreras', valor: panel?.carreras.length ?? '—', icono: 'carrera' },
    { codigo: 'S/03', nombre: 'Pilotos', valor: panel?.pilotos.length ?? '—', icono: 'piloto' },
    { codigo: 'S/04', nombre: 'Equipos', valor: panel?.equipos.length ?? '—', icono: 'equipo' },
    { codigo: 'S/05', nombre: 'Circuitos', valor: panel?.circuitos.length ?? '—', icono: 'circuito' },
  ]

  return (
    <div className="rm-control">
      <div className="rm-control-container">
        <section className="rm-control-hero">
          <div className="rm-control-hero-copy">
            <p className="rm-control-eyebrow"><span aria-hidden="true">⌁</span> Operaciones de carrera</p>
            <h1>Race<br />Control<span>.</span></h1>
            <p className="rm-control-lead">El centro de mando de tu competición de simracing.</p>
            <p className="rm-control-session">
              Sesión activa · {sesion?.usuario.email} · {sesion?.usuario.roles.join(', ')}
            </p>
            <div className="rm-control-actions">
              <Link className="rm-control-button rm-control-button-primary" to="/admin/ligas">
                <span aria-hidden="true">⌑</span> Acceso de administrador
              </Link>
              <a className="rm-control-button rm-control-button-quiet" href="#calendario">
                Ver calendario <span aria-hidden="true">↘</span>
              </a>
            </div>
          </div>
          <div className="rm-control-track" aria-hidden="true">
            <svg viewBox="0 0 640 300" role="presentation">
              <path className="rm-control-track-shadow"
                d="M75 220c-25-10-25-48 0-74l72-78c15-17 32-19 53-19h91c34 0 48-5 65-30l15-22c12-17 25-22 49-20l111 8c34 3 47 20 40 51l-23 95c-6 26-21 38-49 42l-45 7c-23 3-35-1-52-19l-26-27c-12-13-24-16-43-10l-71 22c-21 6-28 17-34 40l-6 24c-7 27-22 38-51 38H118c-19 0-31-8-43-28Z" />
              <path className="rm-control-track-line"
                d="M75 220c-25-10-25-48 0-74l72-78c15-17 32-19 53-19h91c34 0 48-5 65-30l15-22c12-17 25-22 49-20l111 8c34 3 47 20 40 51l-23 95c-6 26-21 38-49 42l-45 7c-23 3-35-1-52-19l-26-27c-12-13-24-16-43-10l-71 22c-21 6-28 17-34 40l-6 24c-7 27-22 38-51 38H118c-19 0-31-8-43-28Z" />
              <circle className="rm-control-track-marker" cx="529" cy="145" r="11" />
              <circle className="rm-control-track-marker-core" cx="529" cy="145" r="4" />
              <path className="rm-control-track-dash" d="M132 78h48l22 18m378 8 30-22h25" />
              <path className="rm-control-track-start" d="M235 49v14m8-14v14m8-14v14" />
            </svg>
          </div>
        </section>

        {datos.error && <MensajeError mensaje={datos.error} reintentar={datos.recargar} />}
        {datos.cargando && !panel && <Cargando texto="Cargando datos de competición…" />}

        <section className="rm-control-metrics" aria-label="Resumen de la competición">
          {metricas.map((metrica) => (
            <Link key={metrica.codigo} className="rm-control-metric" to="/admin/ligas">
              <div className="rm-control-metric-top">
                <IconoControl nombre={metrica.icono} />
                <span>{metrica.codigo}</span>
              </div>
              <strong>{metrica.valor}</strong>
              <span className="rm-control-metric-label">{metrica.nombre}</span>
            </Link>
          ))}
        </section>

        {panel && (
          <>
            <section className="rm-control-overview">
              <div className="rm-control-panel rm-control-calendar" id="calendario">
                <div className="rm-control-panel-heading">
                  <span className="rm-control-panel-icon"><IconoControl nombre="calendario" /></span>
                  <div>
                    <h2>Calendario de carreras</h2>
                    <p>Parrilla, horarios y estado de cada fecha</p>
                  </div>
                  <Link to="/admin/ligas" className="rm-control-panel-action">Administrar <span>↗</span></Link>
                </div>
                <div className="rm-control-table-wrap">
                  <table className="rm-control-table">
                    <thead>
                      <tr><th>Carrera / salida</th><th className="rm-control-circuit-column">Circuito</th><th>Estado</th><th /></tr>
                    </thead>
                    <tbody>
                      {proximas.map((carrera) => (
                        <tr key={`${carrera.ligaId}-${carrera.id}`}>
                          <td>
                            <Link to={`/admin/ligas/${carrera.ligaId}/carreras/${carrera.id}`}>{carrera.nombre}</Link>
                            <small>{carrera.ligaNombre} · {formatearFecha(carrera.fechaHora)}</small>
                          </td>
                          <td className="rm-control-circuit-column">{carrera.circuito ?? 'A definir'}</td>
                          <td><Estado valor={carrera.estado} /></td>
                          <td className="rm-control-row-action">
                            <Link to={`/admin/ligas/${carrera.ligaId}/carreras/${carrera.id}`} aria-label={`Gestionar ${carrera.nombre}`}>↗</Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {proximas.length === 0 && (
                    <div className="rm-control-empty">
                      <IconoControl nombre="carrera" />
                      <strong>Calendario reservado</strong>
                      <span>No hay carreras próximas. Creá una fecha desde el panel de administración.</span>
                      <Link to="/admin/ligas">Gestionar campeonatos <span>↗</span></Link>
                    </div>
                  )}
                </div>
              </div>

              <section className="rm-control-panel rm-control-championships">
                <div className="rm-control-panel-heading">
                  <span className="rm-control-panel-icon"><IconoControl nombre="campeonato" /></span>
                  <div>
                    <h2>Campeonatos</h2>
                    <p>Ligas y temporadas</p>
                  </div>
                  <Link to="/admin/ligas" className="rm-control-panel-action" aria-label="Administrar campeonatos">↗</Link>
                </div>
                <div className="rm-control-panel-body">
                  {panel.ligas.length === 0 ? (
                    <div className="rm-control-empty-inline">
                      <p>Todavía no hay campeonatos creados.</p>
                      <Link to="/admin/ligas">Crear el primero <span>↗</span></Link>
                    </div>
                  ) : (
                    <ul className="rm-control-list">
                      {panel.ligas.slice(0, 5).map((liga) => (
                        <li key={liga.id}>
                          <Link to={`/admin/ligas/${liga.id}`}>
                            <strong>{liga.nombre}</strong>
                            <small>{liga.temporada ?? 'Temporada sin definir'}</small>
                          </Link>
                          <span className={liga.activa ? 'rm-control-active' : 'rm-control-inactive'}>
                            {liga.activa ? 'Activa' : 'Inactiva'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link to="/admin/ligas" className="rm-control-text-link">Administrar campeonatos <span>→</span></Link>
                </div>
              </section>
            </section>

            <section className="rm-control-resources" id="recursos">
              <ResourceCard
                icono="piloto" titulo="Pilotos" subtitulo="Parrilla de participantes"
                elementos={panel.pilotos.slice(0, 4).map((piloto) => ({
                  id: `${piloto.ligaId}-${piloto.id}`,
                  titulo: piloto.nickname,
                  detalle: `${piloto.ligaNombre} · ${piloto.equipo ?? 'Independiente'}`,
                }))}
                total={panel.pilotos.length} vacio="Todavía no hay pilotos registrados."
              />
              <ResourceCard
                icono="equipo" titulo="Equipos" subtitulo="Escuderías inscritas"
                elementos={panel.equipos.slice(0, 4).map((equipo) => ({
                  id: `${equipo.ligaId}-${equipo.id}`,
                  titulo: equipo.nombre,
                  detalle: equipo.ligaNombre,
                }))}
                total={panel.equipos.length} vacio="Todavía no hay equipos registrados."
              />
              <ResourceCard
                icono="circuito" titulo="Circuitos" subtitulo="Pistas de competición"
                elementos={panel.circuitos.slice(0, 4).map((circuito) => ({
                  id: String(circuito.id),
                  titulo: circuito.nombre,
                  detalle: circuito.pais ?? 'Ubicación sin definir',
                }))}
                total={panel.circuitos.length} vacio="Todavía no hay circuitos registrados."
              />
            </section>
          </>
        )}
      </div>
    </div>
  )
}

function ResourceCard({ icono, titulo, subtitulo, elementos, total, vacio }: {
  icono: IconoControlNombre
  titulo: string
  subtitulo: string
  elementos: { id: string; titulo: string; detalle: string }[]
  total: number
  vacio: string
}) {
  return (
    <section className="rm-control-panel rm-control-resource-card">
      <div className="rm-control-panel-heading">
        <span className="rm-control-panel-icon"><IconoControl nombre={icono} /></span>
        <div>
          <h2>{titulo}</h2>
          <p>{subtitulo}</p>
        </div>
        <span className="rm-control-resource-total">{total}</span>
      </div>
      <div className="rm-control-panel-body">
        {elementos.length === 0 ? <p className="rm-control-muted">{vacio}</p> : (
          <ul className="rm-control-resource-list">
            {elementos.map((elemento) => (
              <li key={elemento.id}>
                <strong>{elemento.titulo}</strong>
                <small>{elemento.detalle}</small>
              </li>
            ))}
          </ul>
        )}
        <Link to="/admin/ligas" className="rm-control-text-link">Abrir administración <span>→</span></Link>
      </div>
    </section>
  )
}
