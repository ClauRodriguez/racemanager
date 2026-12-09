import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { publico } from '../../services/publico'
import { useDatos } from '../../utils/useDatos'
import { Cargando, EtiquetaDemo, MensajeError } from '../../componentes/Estado'
import { TablaPosiciones } from '../../componentes/TablaPosiciones'
import { Calendario } from '../../componentes/Calendario'
import { posicionesPorEtapa, type EtapaCampeonato } from '../../utils/clasificacionCopas'

export function CampeonatoPage() {
  const id = Number(useParams().id)
  const [etapa, setEtapa] = useState<EtapaCampeonato>('regular')
  const { datos, cargando, error, noEncontrado, recargar } = useDatos(
    () => Promise.all([publico.campeonato(id), publico.posiciones(id), publico.fechas(id)]), [id])

  if (cargando && !datos) return <Cargando />
  if (error) return <MensajeError mensaje={error} reintentar={noEncontrado ? undefined : recargar} />
  if (!datos) return null
  const [campeonato, posiciones, fechas] = datos
  const posicionesVisibles = posicionesPorEtapa(posiciones, etapa)
  const infoEtapa = {
    regular: 'Clasificación general ordenada por puntos oficiales publicados.',
    oro: 'Los 12 primeros de la clasificación general actual clasifican a la Copa de Oro.',
    plata: 'Desde el puesto 13 en adelante clasifican a la Copa de Plata.',
  }[etapa]

  return (
    <div className="d-grid gap-3">
      <header className="rm-championship-hero">
        <div>
          <p className="rm-championship-kicker mb-1">Campeonato · {campeonato.temporada ?? 'temporada actual'}</p>
          <h1 className="mb-2">{campeonato.nombre}<EtiquetaDemo nombre={campeonato.nombre} /></h1>
          {campeonato.descripcion && <p className="rm-muted mb-0">{campeonato.descripcion}</p>}
        </div>
        <div className="rm-championship-progress">
          <strong>{campeonato.fechasPublicadas}<span>/{campeonato.totalFechas}</span></strong>
          <small>Fechas publicadas</small>
        </div>
      </header>

      <section className="rm-card rm-championship-panel">
        <div className="rm-championship-panel-heading">
          <div className="rm-championship-title">
            <span className="rm-championship-dot" aria-hidden="true" />
            <h2 className="mb-0">{campeonato.nombre}</h2>
          </div>
          <span className="rm-muted small">Puntos oficiales</span>
        </div>

        <div className="rm-championship-stagebar">
          <div className="rm-championship-tabs" role="tablist" aria-label="Etapa del campeonato">
            <button type="button" role="tab" aria-selected={etapa === 'regular'}
              className={`rm-stage-tab ${etapa === 'regular' ? 'active' : ''}`} onClick={() => setEtapa('regular')}>
              Fase regular
            </button>
            <button type="button" role="tab" aria-selected={etapa === 'oro'}
              className={`rm-stage-tab ${etapa === 'oro' ? 'active' : ''}`} onClick={() => setEtapa('oro')}>
              Copa de Oro
            </button>
            <button type="button" role="tab" aria-selected={etapa === 'plata'}
              className={`rm-stage-tab ${etapa === 'plata' ? 'active' : ''}`} onClick={() => setEtapa('plata')}>
              Copa de Plata
            </button>
          </div>
          <span className="rm-stage-description">{infoEtapa}</span>
        </div>

        {posicionesVisibles.length === 0 ? (
          <p className="rm-muted mb-0">
            {posiciones.length === 0
              ? 'Todavía no hay resultados publicados para este campeonato.'
              : 'Todavía no hay pilotos clasificados en esta etapa.'}
          </p>
        ) : (
          <TablaPosiciones filas={posicionesVisibles} clasificacionCopas />
        )}
        <p className="rm-muted small mt-3 mb-0">
          Los puntos se cargan por la organización al revisar los resultados y aplicar sanciones. Solo cuentan carreras publicadas.
        </p>
      </section>

      <section className="rm-card">
        <h2 className="rm-card-title">Calendario y resultados</h2>
        <Calendario fechas={fechas} />
      </section>
    </div>
  )
}
