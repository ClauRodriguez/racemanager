import type { PosicionCampeonato } from '../tipos/api'

export const PILOTOS_COPA_ORO = 12

export type EtapaCampeonato = 'regular' | 'oro' | 'plata'

export function posicionesPorEtapa(
  filas: PosicionCampeonato[],
  etapa: EtapaCampeonato,
): PosicionCampeonato[] {
  if (etapa === 'oro') return filas.slice(0, PILOTOS_COPA_ORO)
  if (etapa === 'plata') return filas.slice(PILOTOS_COPA_ORO)
  return filas
}
