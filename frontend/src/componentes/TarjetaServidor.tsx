import type { EstadoServidor } from '../tipos/api'
import { Estado } from './Estado'

export function TarjetaServidor({ servidor, numero = 1 }: { servidor: EstadoServidor; numero?: number }) {
  const autos = servidor.autos ?? []
  const autosVisibles = autos.slice(0, 2)

  return (
    <article className="rm-card rm-server-card h-100">
      <header className="rm-server-heading">
        <div>
          <div className="rm-server-kicker">Servidor {String(numero).padStart(2, '0')}</div>
          <h3 className="h4 rm-display mb-0">{servidor.nombre}</h3>
        </div>
        <Estado valor={servidor.disponibilidad} />
      </header>

      <dl className="rm-server-details">
        <div className="rm-server-row">
          <dt>Modalidad</dt>
          <dd>{servidor.modalidad || servidor.sesionActual || '—'}</dd>
        </div>
        <div className="rm-server-row">
          <dt>Circuito</dt>
          <dd>{servidor.circuito || '—'}</dd>
        </div>
        <div className="rm-server-row">
          <dt>Autos</dt>
          <dd title={autos.join(', ')}>
            {autos.length === 0 ? '—' : (
              <>
                {autosVisibles.join(', ')}
                {autos.length > autosVisibles.length && ` (+${autos.length - autosVisibles.length} más)`}
              </>
            )}
          </dd>
        </div>
        <div className="rm-server-row">
          <dt>Pilotos</dt>
          <dd className="rm-server-count">
            <strong>{servidor.pilotosConectados ?? '—'}</strong>
            <span> / {servidor.pilotosMaximos ?? '—'}</span>
          </dd>
        </div>
      </dl>

      {servidor.fuente === 'FIXTURE_DESARROLLO' && <p className="rm-demo-tag mb-0">Datos de prueba</p>}
      {servidor.disponibilidad === 'NO_DISPONIBLE' && (
        <p className="rm-muted small mb-0">No se pudo obtener el estado en vivo.</p>
      )}

      <div className="rm-server-actions">
        {servidor.liveTimingUrl && (
          <a className="btn btn-primary btn-sm rm-server-live" href={servidor.liveTimingUrl}
            target="_blank" rel="noopener noreferrer">
            Live timing / entrar ↗
          </a>
        )}
      </div>
    </article>
  )
}
