package com.racemanager.api.servidor;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Component(HttpEstadoServidorProvider.NOMBRE)
public class HttpEstadoServidorProvider implements EstadoServidorProvider {
    public static final String NOMBRE = "http";
    private static final Duration TIMEOUT = Duration.ofSeconds(3);
    private static final int MAX_RESPUESTA = 2_000_000;

    private final HttpClient cliente;
    private final JsonMapper mapper;

    @Autowired
    public HttpEstadoServidorProvider(JsonMapper mapper) {
        this(HttpClient.newBuilder()
            .connectTimeout(TIMEOUT)
            .followRedirects(HttpClient.Redirect.NEVER)
            .build(), mapper);
    }

    HttpEstadoServidorProvider(HttpClient cliente, JsonMapper mapper) {
        this.cliente = cliente;
        this.mapper = mapper;
    }

    @Override
    public EstadoServidor obtenerEstado(ServidorConfigurado servidor) {
        URI uri = uriEstado(servidor);
        if (uri == null) return EstadoServidor.noDisponible(servidor, "URL_INVALIDA", Instant.now());

        try {
            HttpRequest solicitud = HttpRequest.newBuilder(uri)
                .timeout(TIMEOUT)
                .header("Accept", "application/json")
                .GET()
                .build();
            HttpResponse<InputStream> respuesta = cliente.send(solicitud, HttpResponse.BodyHandlers.ofInputStream());
            if (respuesta.statusCode() < 200 || respuesta.statusCode() >= 300) {
                respuesta.body().close();
                return EstadoServidor.noDisponible(servidor, "HTTP_" + respuesta.statusCode(), Instant.now());
            }
            try (InputStream cuerpo = respuesta.body()) {
                byte[] contenido = cuerpo.readNBytes(MAX_RESPUESTA + 1);
                if (contenido.length > MAX_RESPUESTA) {
                    return EstadoServidor.noDisponible(servidor, "RESPUESTA_DEMASIADO_GRANDE", Instant.now());
                }
                return parsear(servidor, contenido, Instant.now());
            }
        } catch (IOException | InterruptedException ex) {
            if (ex instanceof InterruptedException) Thread.currentThread().interrupt();
            return EstadoServidor.noDisponible(servidor, "ERROR_HTTP", Instant.now());
        } catch (RuntimeException ex) {
            return EstadoServidor.noDisponible(servidor, "RESPUESTA_INVALIDA", Instant.now());
        }
    }

    EstadoServidor parsear(ServidorConfigurado servidor, String cuerpo, Instant momento) {
        return parsear(servidor, cuerpo.getBytes(java.nio.charset.StandardCharsets.UTF_8), momento);
    }

    private EstadoServidor parsear(ServidorConfigurado servidor, byte[] cuerpo, Instant momento) {
        try {
            JsonNode raiz = mapper.readTree(cuerpo);
            if (raiz == null || !raiz.isObject()) {
                throw new IllegalArgumentException("Objeto JSON esperado");
            }

            boolean running = raiz.path("running").asBoolean(false);
            boolean online = raiz.path("online").asBoolean(false);
            EstadoServidor.Disponibilidad disponibilidad;
            if (!running) disponibilidad = EstadoServidor.Disponibilidad.OFFLINE;
            else if (online) disponibilidad = EstadoServidor.Disponibilidad.ONLINE;
            else disponibilidad = EstadoServidor.Disponibilidad.NO_DISPONIBLE;

            JsonNode sesion = raiz.path("session");
            String circuito = texto(sesion, "trackName");
            if (circuito.isBlank()) circuito = texto(sesion, "track");
            if (circuito.isBlank()) circuito = texto(raiz, "trackName");

            String sesionActual = texto(sesion, "name");
            if (sesionActual.isBlank()) sesionActual = texto(sesion, "type");

            Integer pilotos = null;
            if (sesion.has("clients")) pilotos = sesion.get("clients").isIntegralNumber()
                ? sesion.get("clients").intValue() : null;
            Integer pilotosMaximos = null;
            if (sesion.has("slots")) pilotosMaximos = sesion.get("slots").isIntegralNumber()
                ? sesion.get("slots").intValue() : null;

            List<String> autos = autos(raiz.path("players"));

            boolean carrera = raiz.path("race").asBoolean(false);
            EstadoServidor.TipoEvento tipoEvento = tipoEvento(texto(sesion, "type"), carrera);

            return new EstadoServidor(
                servidor.id(), servidor.nombre(), disponibilidad, circuito, sesionActual,
                pilotos, running && online, tipoEvento, texto(sesion, "type"), autos,
                pilotosMaximos, servidor.liveTimingSeguro(), servidor.urlIngresoSeguro(),
                momento, "LIVE_TIMING_HTTP");
        } catch (JacksonException ex) {
            throw new IllegalArgumentException("JSON de live timing invalido", ex);
        }
    }

    private static List<String> autos(JsonNode players) {
        if (!players.isArray()) return List.of();
        Set<String> modelos = new LinkedHashSet<>();
        for (JsonNode player : players) {
            String modelo = texto(player, "modelName");
            if (modelo.isBlank()) modelo = texto(player, "model");
            if (!modelo.isBlank()) modelos.add(modelo);
        }
        return new ArrayList<>(modelos);
    }

    private static String texto(JsonNode nodo, String campo) {
        JsonNode valor = nodo.get(campo);
        return valor != null && valor.isTextual() ? valor.textValue() : "";
    }

    private static EstadoServidor.TipoEvento tipoEvento(String tipo, boolean carrera) {
        if (carrera) return EstadoServidor.TipoEvento.CARRERA;
        String normalizado = tipo == null ? "" : tipo.toLowerCase(Locale.ROOT);
        if (normalizado.contains("practice")) return EstadoServidor.TipoEvento.PRACTICA;
        if (normalizado.contains("qual")) return EstadoServidor.TipoEvento.FIN_DE_SEMANA;
        if (normalizado.contains("race")) return EstadoServidor.TipoEvento.CARRERA;
        return EstadoServidor.TipoEvento.OTRO;
    }

    private static URI uriEstado(ServidorConfigurado servidor) {
        String configurada = servidor.urlEstado();
        if (configurada == null || configurada.isBlank()) {
            String live = servidor.liveTimingSeguro();
            if (live == null) return null;
            try {
                URI base = URI.create(live);
                URI relativa = URI.create("/public/live.json");
                configurada = base.resolve(relativa).toString();
            } catch (RuntimeException ex) {
                return null;
            }
        }
        try {
            URI uri = new URI(configurada.trim());
            String esquema = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
            if ((!"http".equals(esquema) && !"https".equals(esquema)) || uri.getHost() == null) return null;
            if (uri.getUserInfo() != null) return null;
            return uri;
        } catch (URISyntaxException ex) {
            return null;
        }
    }
}
