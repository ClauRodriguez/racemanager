package com.racemanager.api.piloto;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Piloto (tabla {@code piloto}). Pertenece a una liga y puede correr sin equipo.
 * No se almacenan identificadores externos del simulador (Steam GUID).
 */
@Entity
@Table(name = "piloto")
public class Piloto {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "liga_id", nullable = false)
    private Long ligaId;
    @Column(name = "equipo_id")
    private Long equipoId;
    @Column(nullable = false, length = 120)
    private String nombre;
    @Column(nullable = false, length = 80)
    private String nickname;
    @Column(nullable = false)
    private boolean activo = true;

    protected Piloto() { }

    public Piloto(Long ligaId, Long equipoId, String nombre, String nickname) {
        this.ligaId = ligaId;
        this.equipoId = equipoId;
        this.nombre = nombre;
        this.nickname = nickname;
    }

    public Long getId() { return id; }
    public Long getLigaId() { return ligaId; }
    public Long getEquipoId() { return equipoId; }
    public String getNombre() { return nombre; }
    public String getNickname() { return nickname; }
    public boolean isActivo() { return activo; }
}
