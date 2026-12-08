package com.racemanager.api.servidor;

import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.json.JsonMapper;

import static org.junit.jupiter.api.Assertions.assertEquals;

class HistorialPilotosServidorServiceTest {
    private final JsonMapper mapper = JsonMapper.builder().build();

    @Test
    void extraeSoloCarrerasDelIndiceYNoAceptaIdsArbitrarios() {
        String html = """
            <html><body><table><tbody>
              <tr><td><span class="badge badge-primary">Race</span></td>
                <td><a href="/results/download/2026_12_3_0_12_RACE.json">JSON</a></td></tr>
              <tr><td><span class="badge badge-primary">Practice</span></td>
                <td><a href="/results/download/2026_12_2_23_7_PRACTICE.json">JSON</a></td></tr>
            </tbody></table></body></html>
            """;

        assertEquals(List.of("2026_12_3_0_12_RACE"), HistorialPilotosServidorService.idsCarreras(html));
    }

    @Test
    void sumaCarrerasVictoriasPodiosYMejorVueltaSinDuplicarElMismoGuidEnUnaCarrera() {
        String carreraUno = """
            {
              "Type": "RACE",
              "Result": [
                {"DriverName":"Ana","DriverGuid":"id-ana","CarId":1,"TotalTime":10000,"BestLap":800},
                {"DriverName":"Ana","DriverGuid":"id-ana","CarId":2,"TotalTime":11000,"BestLap":750},
                {"DriverName":"Beto","DriverGuid":"id-beto","CarId":3,"TotalTime":0,"BestLap":999999999}
              ],
              "Laps": [{"CarId":1,"LapTime":800},{"CarId":2,"LapTime":750}]
            }
            """;
        String carreraDos = """
            {
              "Type": "RACE",
              "Result": [
                {"DriverName":"Caro","DriverGuid":"id-caro","CarId":4,"TotalTime":9000,"BestLap":700},
                {"DriverName":"Ana","DriverGuid":"id-ana","CarId":5,"TotalTime":9500,"BestLap":740}
              ]
            }
            """;
        String clasificacion = """
            {"Type":"QUALIFY","Result":[{"DriverName":"Zoe","DriverGuid":"id-zoe","CarId":6,"TotalTime":1,"BestLap":500}]}
            """;

        var historial = HistorialPilotosServidorService.resumir(
            "POLEMAN", List.of(carreraUno, carreraDos, clasificacion),
            Instant.parse("2026-12-08T18:00:00Z"), mapper);

        assertEquals(2, historial.carrerasAnalizadas());
        assertEquals(2, historial.pilotos().size());

        var ana = historial.pilotos().stream().filter(p -> p.nombre().equals("Ana")).findFirst().orElseThrow();
        assertEquals(2, ana.carreras());
        assertEquals(1, ana.victorias());
        assertEquals(2, ana.podios());
        assertEquals(1, ana.mejorPosicion());
        assertEquals(740L, ana.mejorVueltaMs());

        var caro = historial.pilotos().stream().filter(p -> p.nombre().equals("Caro")).findFirst().orElseThrow();
        assertEquals(1, caro.carreras());
        assertEquals(1, caro.victorias());
        assertEquals(1, caro.podios());
    }
}
