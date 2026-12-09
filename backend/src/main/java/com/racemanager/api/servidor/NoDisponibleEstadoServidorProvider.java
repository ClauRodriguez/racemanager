package com.racemanager.api.servidor;

import java.time.Clock;
import java.time.Instant;

import org.springframework.stereotype.Component;

/**
 * Proveedor por defecto cuando no se configura una fuente HTTP. No presenta datos ficticios
 * como reales.
 */
@Component(NoDisponibleEstadoServidorProvider.NOMBRE)
public class NoDisponibleEstadoServidorProvider implements EstadoServidorProvider {
    public static final String NOMBRE = "no-disponible";
    private final Clock reloj = Clock.systemUTC();

    @Override
    public EstadoServidor obtenerEstado(ServidorConfigurado servidor) {
        return EstadoServidor.noDisponible(servidor, "NO_CONFIGURADA", Instant.now(reloj));
    }
}
