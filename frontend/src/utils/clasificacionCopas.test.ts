import { describe, expect, it } from 'vitest'
import { posicionesPorEtapa, PILOTOS_COPA_ORO } from './clasificacionCopas'
import type { PosicionCampeonato } from '../tipos/api'

const filas: PosicionCampeonato[] = Array.from({ length: 14 }, (_, indice) => ({
  posicion: indice + 1,
  pilotoId: indice + 1,
  piloto: `Piloto ${indice + 1}`,
  nombre: `Nombre ${indice + 1}`,
  equipo: null,
  puntos: 100 - indice,
  diferencia: indice,
  carreras: 1,
  victorias: 0,
  podios: 0,
}))

describe('posicionesPorEtapa', () => {
  it('clasifica los primeros doce en Oro y del puesto trece en adelante en Plata', () => {
    expect(posicionesPorEtapa(filas, 'oro')).toHaveLength(PILOTOS_COPA_ORO)
    expect(posicionesPorEtapa(filas, 'oro').at(-1)?.posicion).toBe(12)
    expect(posicionesPorEtapa(filas, 'plata').map((fila) => fila.posicion)).toEqual([13, 14])
  })

  it('no altera la clasificación regular ni falla si todavía no hay pilotos de Plata', () => {
    expect(posicionesPorEtapa(filas, 'regular')).toEqual(filas)
    expect(posicionesPorEtapa(filas.slice(0, 5), 'plata')).toEqual([])
  })
})
