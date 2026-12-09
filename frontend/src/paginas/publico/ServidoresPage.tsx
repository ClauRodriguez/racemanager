import { publico } from '../../services/publico'
import { formatearFecha } from '../../utils/formato'
import { useDatos } from '../../utils/useDatos'
import { Cargando, MensajeError } from '../../componentes/Estado'
import { TarjetaServidor } from '../../componentes/TarjetaServidor'

/** Estado de los servidores; se actualiza cada 30 segundos. */
export function ServidoresPage() {
  const { datos, cargando, error, recargar } = useDatos(publico.servidores, [], 30_000)
  const actualizado = datos?.find((s) => s.actualizadoEn)?.actualizadoEn ?? null

  return (
    <div className="d-grid gap-3">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-2">
        <div>
          <h1 className="mb-1">Servidores activos</h1>
          <p className="rm-muted mb-0">Estado en vivo, modalidad y opciones para conectarte.</p>
        </div>
        <div className="d-flex align-items-center gap-3">
          <small className="rm-muted">
            {actualizado ? `Actualizado: ${formatearFecha(actualizado)}` : 'Actualización automática cada 30 s'}
          </small>
          <button type="button" className="btn btn-sm btn-outline-light"
            onClick={recargar} disabled={cargando}>
            Actualizar
          </button>
        </div>
      </div>
      {cargando && !datos && <Cargando />}
      {error && <MensajeError mensaje={error} reintentar={recargar} />}
      {datos && datos.length === 0 && (
        <div className="rm-card"><p className="mb-0 rm-muted">La organización todavía no configuró servidores.</p></div>
      )}
      <div className="row g-3">
        {(datos ?? []).map((s, indice) => (
          <div key={s.id} className="col-md-6"><TarjetaServidor servidor={s} numero={indice + 1} /></div>
        ))}
      </div>
    </div>
  )
}
