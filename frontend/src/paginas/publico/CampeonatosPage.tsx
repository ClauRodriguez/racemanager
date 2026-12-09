import { Link } from 'react-router-dom'
import { publico } from '../../services/publico'
import { useDatos } from '../../utils/useDatos'
import { Cargando, EtiquetaDemo, MensajeError } from '../../componentes/Estado'

export function CampeonatosPage() {
  const { datos, cargando, error, recargar } = useDatos(publico.campeonatos, [])
  return (
    <div className="d-grid gap-3">
      <header className="rm-championship-list-heading">
        <div>
          <p className="rm-championship-kicker mb-1">Assetto Corsa · temporada actual</p>
          <h1 className="mb-1">Campeonatos y fechas libres</h1>
          <p className="rm-muted mb-0">Consultá tablas por etapa, fechas y resultados oficiales.</p>
        </div>
      </header>
      {cargando && !datos && <Cargando />}
      {error && <MensajeError mensaje={error} reintentar={recargar} />}
      {datos && datos.length === 0 && <p className="rm-muted">Todavía no hay campeonatos.</p>}
      <div className="row g-3">
        {(datos ?? []).map((c) => (
          <div key={c.id} className="col-md-6 col-xl-4">
            <Link to={`/campeonatos/${c.id}`} className="rm-list-link rm-championship-link">
              <div className="rm-card rm-championship-card h-100">
                <div className="rm-championship-card-main">
                  <div className="d-flex justify-content-between align-items-start gap-2">
                    <span className="rm-championship-kicker">{c.temporada ?? 'Campeonato'}</span>
                    <span className="rm-championship-status">
                      {c.totalFechas > 0 && c.fechasPublicadas >= c.totalFechas
                        ? 'Finalizado'
                        : c.fechasPublicadas > 0 ? 'En curso' : 'Nuevo'}
                    </span>
                  </div>
                  <div className="h3 rm-display mb-1">{c.nombre}<EtiquetaDemo nombre={c.nombre} /></div>
                  {c.descripcion && <p className="rm-muted small mb-0">{c.descripcion}</p>}
                </div>
                <div className="rm-championship-card-footer">
                  <span>{c.fechasPublicadas} de {c.totalFechas} fechas publicadas</span>
                  {c.proximaFecha && <span>Próxima: {c.proximaFecha.nombre}</span>}
                  <strong>Ver campeonato <span aria-hidden="true">›</span></strong>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </div>
  )
}
