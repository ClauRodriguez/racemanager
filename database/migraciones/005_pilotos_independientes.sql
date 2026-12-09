-- =============================================================================
-- RaceManager — Migración 005: pilotos independientes
-- Aplicar DESPUÉS de las migraciones 002, 003 y 004 en bases existentes.
-- Las bases nuevas creadas con database/schema.sql ya incluyen estos cambios.
-- =============================================================================

USE racemanager;

ALTER TABLE piloto
  ADD COLUMN liga_id BIGINT UNSIGNED NULL AFTER id,
  MODIFY COLUMN equipo_id BIGINT UNSIGNED NULL;

UPDATE piloto p
JOIN equipo e ON e.id = p.equipo_id
SET p.liga_id = e.liga_id;

ALTER TABLE piloto
  MODIFY COLUMN liga_id BIGINT UNSIGNED NOT NULL,
  ADD COLUMN equipo_id_unico BIGINT UNSIGNED GENERATED ALWAYS AS (IFNULL(equipo_id, 0)) STORED,
  ADD KEY ix_piloto_equipo (equipo_id),
  ADD CONSTRAINT fk_piloto_liga FOREIGN KEY (liga_id) REFERENCES liga (id);

ALTER TABLE piloto
  ADD UNIQUE KEY uk_piloto_liga_equipo_nickname (liga_id, equipo_id_unico, nickname);

ALTER TABLE piloto
  DROP INDEX uk_piloto_equipo_nickname;
