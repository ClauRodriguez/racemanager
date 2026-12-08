package com.racemanager.api.servidor;

public class HistorialPilotosNoDisponibleException extends RuntimeException {
    private static final long serialVersionUID = 1L;

    public HistorialPilotosNoDisponibleException(String mensaje) {
        super(mensaje);
    }

    public HistorialPilotosNoDisponibleException(String mensaje, Throwable causa) {
        super(mensaje, causa);
    }
}
