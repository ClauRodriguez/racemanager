package com.racemanager.api.servidor;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.text.Normalizer;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import com.racemanager.api.publico.PublicoDtos.HistorialPilotosServidor;
import com.racemanager.api.publico.PublicoDtos.PilotoHistorialServidor;

/**
 * Importa el historial de carreras públicas del live timing y agrega estadísticas por piloto.
 * Los GUID del servidor solo se usan como clave interna para deduplicar pilotos.
 */
@Service
public class HistorialPilotosServidorService {
    private static final Logger LOG = LoggerFactory.getLogger(HistorialPilotosServidorService.class);
    private static final Duration TIMEOUT = Duration.ofSeconds(3);
    private static final Duration CACHE = Duration.ofMinutes(10);
    private static final int MAX_HTML = 1_000_000;
    private static final int MAX_JSON = 2_000_000;
    private static final int MAX_CARRERAS = 100;
    private static final long VUELTA_INVALIDA = 999_999_999L;
    private static final Pattern FILAS = Pattern.compile("(?is)<tr\\b[^>]*>(.*?)</tr>");
    private static final Pattern CARRERA = Pattern.compile(
        "(?is)<span\\b[^>]*class=\"[^\"]*badge-primary[^\"]*\"[^>]*>\\s*Race\\s*</span>");
    private static final Pattern ENLACE_JSON = Pattern.compile(
        "href=\"/results/download/([A-Za-z0-9_-]+)\\.json\"");

    private final ServidoresProperties propiedades;
    private final JsonMapper mapper;
    private final HttpClient cliente;
    private volatile CacheEnMemoria cache;

    @Autowired
    public HistorialPilotosServidorService(ServidoresProperties propiedades, JsonMapper mapper) {
        this(propiedades, mapper, HttpClient.newBuilder()
            .connectTimeout(TIMEOUT)
            .followRedirects(HttpClient.Redirect.NEVER)
            .build());
    }

    HistorialPilotosServidorService(ServidoresProperties propiedades, JsonMapper mapper, HttpClient cliente) {
        this.propiedades = propiedades;
        this.mapper = mapper;
        this.cliente = cliente;
    }

    public HistorialPilotosServidor obtener() {
        Instant ahora = Instant.now();
        CacheEnMemoria actual = cache;
        if (actual != null && actual.venceEn().isAfter(ahora)) return actual.datos();

        synchronized (this) {
            actual = cache;
            ahora = Instant.now();
            if (actual != null && actual.venceEn().isAfter(ahora)) return actual.datos();
            HistorialPilotosServidor nuevo = cargar(ahora);
            cache = new CacheEnMemoria(ahora.plus(CACHE), nuevo);
            return nuevo;
        }
    }

    private HistorialPilotosServidor cargar(Instant actualizadoEn) {
        ServidorConfigurado servidor = propiedades.listaSegura().stream().findFirst()
            .orElseThrow(() -> new HistorialPilotosNoDisponibleException(
                "No hay servidores configurados para consultar el historial de pilotos"));
        URI origen = origenResultados(servidor);
        String html = obtenerTexto(origen.resolve("/results?q=Race"), MAX_HTML, "índice de carreras");
        List<String> idsCarreras = idsCarreras(html);
        if (idsCarreras.size() > MAX_CARRERAS) {
            throw new HistorialPilotosNoDisponibleException(
                "El historial del servidor supera el máximo de carreras consultable");
        }

        List<String> resultados = new ArrayList<>();
        for (String idCarrera : idsCarreras) {
            URI uri = origen.resolve("/results/download/" + idCarrera + ".json");
            resultados.add(obtenerTexto(uri, MAX_JSON, "resultado de carrera"));
        }
        return resumir(servidor.nombre(), resultados, actualizadoEn, mapper);
    }

    static HistorialPilotosServidor resumir(
        String nombreServidor,
        List<String> resultados,
        Instant actualizadoEn,
        JsonMapper mapper) {
        Map<String, AcumuladoPiloto> acumulados = new HashMap<>();
        int carrerasAnalizadas = 0;
        for (int indice = 0; indice < resultados.size(); indice++) {
            JsonNode resultado = leerJson(mapper, resultados.get(indice), Integer.toString(indice + 1));
            if (!"RACE".equalsIgnoreCase(texto(resultado, "Type"))) continue;
            carrerasAnalizadas++;
            acumularCarrera(resultado, Integer.toString(indice + 1), acumulados);
        }

        List<PilotoHistorialServidor> pilotos = acumulados.values().stream()
            .map(AcumuladoPiloto::aDto)
            .sorted(Comparator.comparingInt(PilotoHistorialServidor::carreras).reversed()
                .thenComparing(Comparator.comparingInt(PilotoHistorialServidor::victorias).reversed())
                .thenComparing(Comparator.comparingInt(PilotoHistorialServidor::podios).reversed())
                .thenComparing(p -> p.mejorPosicion() == null ? Integer.MAX_VALUE : p.mejorPosicion())
                .thenComparing(PilotoHistorialServidor::nombre, String.CASE_INSENSITIVE_ORDER))
            .toList();
        return new HistorialPilotosServidor(nombreServidor, carrerasAnalizadas, actualizadoEn, pilotos);
    }

    static List<String> idsCarreras(String html) {
        if (html == null || !html.toLowerCase(Locale.ROOT).contains("</html>")) {
            throw new HistorialPilotosNoDisponibleException("El servidor devolvió un índice de resultados inválido");
        }
        Matcher filas = FILAS.matcher(html);
        Set<String> ids = new LinkedHashSet<>();
        while (filas.find()) {
            String fila = filas.group(1);
            if (!CARRERA.matcher(fila).find()) continue;
            Matcher enlace = ENLACE_JSON.matcher(fila);
            if (!enlace.find()) {
                throw new HistorialPilotosNoDisponibleException(
                    "Una carrera del índice no contiene un enlace JSON válido");
            }
            ids.add(enlace.group(1));
        }
        return List.copyOf(ids);
    }

    private static void acumularCarrera(JsonNode raiz, String idCarrera, Map<String, AcumuladoPiloto> acumulados) {
        JsonNode resultados = raiz.path("Result");
        if (!resultados.isArray()) {
            throw new HistorialPilotosNoDisponibleException(
                "El resultado de carrera no contiene una clasificación válida");
        }
        Set<Integer> autosConVueltas = autosConVueltas(raiz.path("Laps"));
        Map<String, Participacion> porPiloto = new LinkedHashMap<>();
        int posicion = 0;
        for (JsonNode resultado : resultados) {
            posicion++;
            String nombre = texto(resultado, "DriverName").trim();
            if (nombre.isBlank()) continue;
            int carId = entero(resultado, "CarId", -1);
            long tiempoTotal = enteroLargo(resultado, "TotalTime", 0);
            if (tiempoTotal <= 0 && !autosConVueltas.contains(carId)) continue;

            String guid = texto(resultado, "DriverGuid").trim();
            String clave = guid.isBlank() ? normalizar(nombre) : "guid:" + guid;
            if (clave.isBlank()) continue;
            long mejorVuelta = enteroLargo(resultado, "BestLap", VUELTA_INVALIDA);
            Long vueltaValida = mejorVuelta > 0 && mejorVuelta < VUELTA_INVALIDA ? mejorVuelta : null;
            Participacion nueva = new Participacion(nombre, posicion, vueltaValida);
            porPiloto.merge(clave, nueva, Participacion::combinar);
        }

        porPiloto.forEach((clave, participacion) ->
            acumulados.computeIfAbsent(clave, unused -> new AcumuladoPiloto(participacion.nombre()))
                .registrar(idCarrera, participacion));
    }

    private static Set<Integer> autosConVueltas(JsonNode vueltas) {
        if (!vueltas.isArray()) return Set.of();
        Set<Integer> autos = new HashSet<>();
        for (JsonNode vuelta : vueltas) {
            int carId = entero(vuelta, "CarId", -1);
            long tiempo = enteroLargo(vuelta, "LapTime", 0);
            if (carId >= 0 && tiempo > 0 && tiempo < VUELTA_INVALIDA) autos.add(carId);
        }
        return autos;
    }

    private String obtenerTexto(URI uri, int limite, String recurso) {
        HttpRequest solicitud = HttpRequest.newBuilder(uri)
            .timeout(TIMEOUT)
            .header("Accept", "application/json, text/html")
            .GET()
            .build();
        try {
            HttpResponse<InputStream> respuesta = cliente.send(solicitud, HttpResponse.BodyHandlers.ofInputStream());
            if (respuesta.statusCode() < 200 || respuesta.statusCode() >= 300) {
                respuesta.body().close();
                throw new HistorialPilotosNoDisponibleException(
                    "El servidor respondió HTTP " + respuesta.statusCode() + " al consultar el " + recurso);
            }
            try (InputStream cuerpo = respuesta.body()) {
                byte[] contenido = cuerpo.readNBytes(limite + 1);
                if (contenido.length > limite) {
                    throw new HistorialPilotosNoDisponibleException(
                        "El " + recurso + " supera el tamaño máximo permitido");
                }
                return new String(contenido, java.nio.charset.StandardCharsets.UTF_8);
            }
        } catch (IOException ex) {
            LOG.warn("Fallo de red al consultar {}: {}", uri.getPath(), ex.getMessage());
            throw new HistorialPilotosNoDisponibleException(
                "No se pudo conectar con el servidor para consultar el historial de pilotos", ex);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new HistorialPilotosNoDisponibleException(
                "Se interrumpió la consulta del historial de pilotos", ex);
        }
    }

    private static JsonNode leerJson(JsonMapper mapper, String json, String idCarrera) {
        try {
            JsonNode raiz = mapper.readTree(json);
            if (raiz == null || !raiz.isObject()) {
                throw new HistorialPilotosNoDisponibleException(
                    "El servidor devolvió un resultado inválido para la carrera " + idCarrera);
            }
            return raiz;
        } catch (JacksonException ex) {
            throw new HistorialPilotosNoDisponibleException(
                "El servidor devolvió JSON inválido para la carrera " + idCarrera, ex);
        }
    }

    private static URI origenResultados(ServidorConfigurado servidor) {
        String url = servidor.liveTimingSeguro();
        if (url == null) url = servidor.urlEstado();
        if (url == null || url.isBlank()) {
            throw new HistorialPilotosNoDisponibleException(
                "El servidor no tiene una URL HTTP configurada para consultar sus resultados");
        }
        try {
            URI base = URI.create(url);
            String esquema = base.getScheme() == null ? "" : base.getScheme().toLowerCase(Locale.ROOT);
            if ((!esquema.equals("https") && !esquema.equals("http"))
                    || base.getHost() == null || base.getUserInfo() != null) {
                throw new HistorialPilotosNoDisponibleException(
                    "La URL configurada para los resultados del servidor no es válida");
            }
            return new URI(esquema, null, base.getHost(), base.getPort(), "/", null, null);
        } catch (URISyntaxException | IllegalArgumentException ex) {
            throw new HistorialPilotosNoDisponibleException(
                "La URL configurada para los resultados del servidor no es válida", ex);
        }
    }

    private static JsonNode leerCampo(JsonNode nodo, String campo) {
        return nodo == null ? null : nodo.get(campo);
    }

    private static String texto(JsonNode nodo, String campo) {
        JsonNode valor = leerCampo(nodo, campo);
        return valor != null && valor.isTextual() ? valor.textValue() : "";
    }

    private static int entero(JsonNode nodo, String campo, int predeterminado) {
        JsonNode valor = leerCampo(nodo, campo);
        return valor != null && valor.isIntegralNumber() && valor.canConvertToInt()
            ? valor.intValue() : predeterminado;
    }

    private static long enteroLargo(JsonNode nodo, String campo, long predeterminado) {
        JsonNode valor = leerCampo(nodo, campo);
        return valor != null && valor.isIntegralNumber() && valor.canConvertToLong()
            ? valor.longValue() : predeterminado;
    }

    private static String normalizar(String nombre) {
        return Normalizer.normalize(nombre, Normalizer.Form.NFD)
            .replaceAll("\\p{M}+", "")
            .trim()
            .replaceAll("\\s+", " ")
            .toLowerCase(Locale.ROOT);
    }

    private record CacheEnMemoria(Instant venceEn, HistorialPilotosServidor datos) { }

    private record Participacion(String nombre, int posicion, Long mejorVueltaMs) {
        private static Participacion combinar(Participacion anterior, Participacion nueva) {
            String nombre = anterior.nombre();
            int posicion = Math.min(anterior.posicion(), nueva.posicion());
            Long mejorVuelta = minimo(anterior.mejorVueltaMs(), nueva.mejorVueltaMs());
            return new Participacion(nombre, posicion, mejorVuelta);
        }
    }

    private static Long minimo(Long a, Long b) {
        if (a == null) return b;
        if (b == null) return a;
        return Math.min(a, b);
    }

    private static final class AcumuladoPiloto {
        private String nombre;
        private final Set<String> carreras = new HashSet<>();
        private int victorias;
        private int podios;
        private Integer mejorPosicion;
        private Long mejorVueltaMs;

        private AcumuladoPiloto(String nombre) {
            this.nombre = nombre;
        }

        private void registrar(String idCarrera, Participacion participacion) {
            if (!carreras.add(idCarrera)) return;
            if (nombre.isBlank()) nombre = participacion.nombre();
            int posicion = participacion.posicion();
            if (mejorPosicion == null || posicion < mejorPosicion) mejorPosicion = posicion;
            if (posicion == 1) victorias++;
            if (posicion <= 3) podios++;
            mejorVueltaMs = minimo(mejorVueltaMs, participacion.mejorVueltaMs());
        }

        private PilotoHistorialServidor aDto() {
            return new PilotoHistorialServidor(
                nombre, carreras.size(), victorias, podios, mejorPosicion, mejorVueltaMs);
        }
    }
}
