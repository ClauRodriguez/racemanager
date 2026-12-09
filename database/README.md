# Base de datos RaceManager

Esquema MySQL 8 (requiere 8.0.16 o superior por las restricciones `CHECK`).

| Archivo | Descripción |
|---|---|
| `schema.sql` | Creación de la base, tablas, claves foráneas y roles iniciales (versión 4). |
| `migraciones/002_importacion_y_publicacion.sql` | Actualiza una base creada con la versión 1 del esquema. |
| `migraciones/003_detalle_importacion.sql` | Añade la vista previa JSON normalizada para el importador nativo. |
| `pruebas/verificar-restricciones.sql` | Prueba automática de las restricciones (duplicados, una confirmada por carrera, publicación auditada). Solo sobre bases de prueba; la ejecuta el CI. |
| `migraciones/004_mvp_campeonato_publico.sql` | Puntos oficiales por resultado (`resultado_sesion.puntos`). |
| `migraciones/005_pilotos_independientes.sql` | Liga directa del piloto y equipo opcional. |
| `demo/datos-demo.sql` | Campeonato DEMO **ficticio** (10 pilotos, 5 fechas, 2 publicadas). Generado por `demo/generar_datos_demo.py`. |
| `datos-desarrollo.sql` | Usuarios y ligas de ejemplo **solo para desarrollo** (contraseña documentada en el archivo). |

Documentación del modelo: [`docs/db/modelo-datos.md`](../docs/db/modelo-datos.md)

## Base nueva

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/datos-desarrollo.sql   # opcional, solo desarrollo
```

## Base existente

Con un respaldo previo, ejecutar solo las migraciones pendientes en orden:
```bash
mysql -u root -p < database/migraciones/002_importacion_y_publicacion.sql
mysql -u root -p < database/migraciones/003_detalle_importacion.sql
mysql -u root -p < database/migraciones/004_mvp_campeonato_publico.sql
mysql -u root -p < database/migraciones/005_pilotos_independientes.sql
```
Si la base ya tiene la migración 004, aplicar únicamente `005_pilotos_independientes.sql`.

## Usuario de aplicación

No conectar la API con `root`. Crear un usuario con permisos solo sobre la base:

```sql
CREATE USER 'racemanager'@'localhost' IDENTIFIED BY '<contraseña-local>';
GRANT SELECT, INSERT, UPDATE, DELETE ON racemanager.* TO 'racemanager'@'localhost';
```

La contraseña se pasa a la API mediante la variable de entorno `DB_PASSWORD`.
