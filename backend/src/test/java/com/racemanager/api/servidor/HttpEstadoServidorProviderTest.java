package com.racemanager.api.servidor;

import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.json.JsonMapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class HttpEstadoServidorProviderTest {

    @Test
    void transformaLiveJsonRealAlEstadoNeutral() {
        String json = """
            {
              "running": true,
              "online": true,
              "race": false,
              "session": {
                "name": "Practice",
                "type": "Practice",
                "track": "parana_h22",
                "trackName": "parana_h22",
                "clients": 2,
                "slots": 36
              },
              "players": [
                {"modelName": "2024 OG Chevy-rabipmods_POLEMAN", "model": "24_tc_chivo-rabiptv_psr"},
                {"modelName": "2024 OG Falcon-rabipmods_POLEMAN", "model": "24_tc_falcon-rabiptv_psr"},
                {"modelName": "2024 OG Chevy-rabipmods_POLEMAN", "model": "24_tc_chivo-rabiptv_psr"}
              ]
            }
            """;
        ServidorConfigurado servidor = new ServidorConfigurado(
            "poleman", "POLEMAN ARG SIM",
            "https://br.assettohosting.com:10527/public/live.json",
            "https://br.assettohosting.com:10527/",
            "https://acstuff.ru/s/q:race/online/join?ip=24.152.39.252&httpPort=8527");
        Instant momento = Instant.parse("2026-12-08T16:32:20Z");

        EstadoServidor estado = provider().parsear(servidor, json, momento);

        assertEquals(EstadoServidor.Disponibilidad.ONLINE, estado.disponibilidad());
        assertEquals("parana_h22", estado.circuito());
        assertEquals("Practice", estado.sesionActual());
        assertEquals("Practice", estado.modalidad());
        assertEquals(2, estado.pilotosConectados());
        assertEquals(36, estado.pilotosMaximos());
        assertEquals(List.of(
            "2024 OG Chevy-rabipmods_POLEMAN",
            "2024 OG Falcon-rabipmods_POLEMAN"), estado.autos());
        assertEquals("https://br.assettohosting.com:10527/", estado.liveTimingUrl());
        assertEquals("https://acstuff.ru/s/q:race/online/join?ip=24.152.39.252&httpPort=8527",
            estado.urlIngreso());
        assertEquals(EstadoServidor.TipoEvento.PRACTICA, estado.tipoEvento());
        assertTrue(estado.eventoEnCurso());
        assertEquals("LIVE_TIMING_HTTP", estado.fuente());
    }

    @Test
    void servidorDetenidoSeReportaOffline() {
        String json = """
            {"running": false, "online": false, "session": {"trackName": "Parana"}}
            """;
        ServidorConfigurado servidor = new ServidorConfigurado(
            "poleman", "POLEMAN", null,
            "https://br.assettohosting.com:10527/", null);

        EstadoServidor estado = provider().parsear(
            servidor, json, Instant.parse("2026-12-08T16:32:20Z"));

        assertEquals(EstadoServidor.Disponibilidad.OFFLINE, estado.disponibilidad());
        assertEquals("Parana", estado.circuito());
    }

    @Test
    void accesoSoloEntregaUrlsHttpSeguras() {
        ServidorConfigurado servidor = new ServidorConfigurado(
            "poleman", "POLEMAN", null, "javascript:alert(1)", "https://usuario:clave@example.org/");

        assertEquals(null, servidor.liveTimingSeguro());
        assertEquals(null, servidor.urlIngresoSeguro());
    }

    private static HttpEstadoServidorProvider provider() {
        return new HttpEstadoServidorProvider(JsonMapper.builder().build());
    }
}
