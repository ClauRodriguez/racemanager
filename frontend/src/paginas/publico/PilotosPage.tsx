import { useState } from 'react'
import { publico } from '../../services/publico'
import { formatearFecha, formatearTiempo } from '../../utils/formato'
import { useDatos } from '../../utils/useDatos'
import { Cargando, MensajeError } from '../../componentes/Estado'

export function PilotosPage() {
  const { datos, cargando, error, recargar } = useDatos(publico.historialPilotos, [], 10 * 60_000)
  const [filtro, setFiltro] = useState('')
  const texto = filtro.trim().toLocaleLowerCase()
  const visibles = (datos?.pilotos ?? []).filter((piloto) => piloto.nombre.toLocaleLowerCase().includes(texto))

  return (
    <div className="d-grid gap-3">
      <header className="d-flex flex-wrap justify-content-between align-items-end gap-3">
        <div>
          <p className="rm-pilot-kicker mb-1">Estadísticas e historial</p>
          <h1 className="mb-1">Pilotos{datos ? ` (${datos.pilotos.length})` : ''}</h1>
          <p className="rm-muted mb-0">
            Historial de carreras de {datos?.servidor ?? 'los servidores configurados'}.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <input className="form-control" style={{ maxWidth: 280 }} placeholder="Buscar piloto"
            value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Buscar piloto" />
          <button type="button" className="btn btn-sm btn-outline-light" onClick={recargar} disabled={cargando}>
            Actualizar
          </button>
        </div>
      </header>

      {cargando && !datos && <Cargando texto="Consultando el historial de carreras…" />}
      {error && <MensajeError mensaje={error} reintentar={recargar} />}
      {datos && (
        <>
          <p className="rm-muted small mb-0">
            {datos.carrerasAnalizadas} carreras analizadas · actualizado {formatearFecha(datos.actualizadoEn)}.
            {' '}Solo cuenta carreras con participación registrada; no incluye prácticas, clasificación ni puntos.
          </p>
          {visibles.length === 0 ? (
            <p className="rm-muted mb-0">
              {datos.pilotos.length === 0 ? 'No hay resultados de carreras disponibles.' : 'No se encontraron pilotos.'}
            </p>
          ) : (
            <ol className="rm-pilot-list list-unstyled mb-0" aria-label="Historial de pilotos">
              {visibles.map((piloto, indice) => (
                <li className="rm-pilot-row" key={`${piloto.nombre}-${indice}`}>
                  <span className="rm-pilot-position" aria-hidden="true">{String(indice + 1).padStart(2, '0')}</span>
                  <div className="rm-pilot-name">
                    <span className="rm-display">{piloto.nombre}</span>
                    <small className="rm-muted">
                      Mejor puesto: {piloto.mejorPosicion ?? '—'} · Vuelta rápida: {formatearTiempo(piloto.mejorVueltaMs)}
                    </small>
                  </div>
                  <div className="rm-pilot-metrics">
                    <span><strong>{piloto.carreras}</strong><small>Carreras</small></span>
                    <span><strong>{piloto.victorias}</strong><small>Victorias</small></span>
                    <span><strong>{piloto.podios}</strong><small>Podios</small></span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  )
}
