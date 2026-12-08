# Estado de servidores de Assetto Corsa

## Diseño

```text
GET /api/public/servidores ──► ServidorService (caché 15 s, degradación) ──► EstadoServidorProvider
                                       ▲                                        ├─ no-disponible (producción por defecto)
             configuración confiable (racemanager.servidores.lista)              ├─ fixture (solo perfiles dev/test)
                                                                                 └─ http (live timing HTTP)
```

- **DTO neutral** `EstadoServidor`: id, nombre, disponibilidad (`ONLINE` / `OFFLINE` /
  `NO_DISPONIBLE`), circuito, sesión y modalidad, autos presentes en los datos de timing, pilotos
  conectados y capacidad máxima, enlaces de live timing y acceso, momento de actualización y
  **fuente** del dato.
- **Sin SSRF:** los servidores se declaran en la configuración del backend; el público nunca envía
  URLs. El enlace de live timing solo se entrega si es `http`/`https`.
- **Sin datos inventados:** si la fuente no responde, se devuelve `NO_DISPONIBLE` u `OFFLINE`.
  El proveedor `fixture` (datos de prueba identificados como `FIXTURE_DESARROLLO`) no se registra
  en producción aunque se configure.
- **Frontend:** `/servidores` y el inicio consultan cada 30 s.

## Configuración

```properties
racemanager.servidores.proveedor=http
racemanager.servidores.lista[0].id=principal
racemanager.servidores.lista[0].nombre=POLEMAN ARG SIM
racemanager.servidores.lista[0].url-estado=https://br.assettohosting.com:10527/public/live.json
racemanager.servidores.lista[0].url-live-timing=https://br.assettohosting.com:10527/
racemanager.servidores.lista[0].url-ingreso=https://acstuff.ru/s/q:race/online/join?ip=24.152.39.252&httpPort=8527
```

Como variables de entorno (Railway): `RACEMANAGER_SERVIDORES_LISTA_0_ID`,
`RACEMANAGER_SERVIDORES_LISTA_0_NOMBRE`, `RACEMANAGER_SERVIDORES_LISTA_0_URL_ESTADO` y
`RACEMANAGER_SERVIDORES_LISTA_0_URL_LIVE_TIMING`; `RACEMANAGER_SERVIDORES_LISTA_0_URL_INGRESO`
es opcional.

## Datos disponibles del adaptador HTTP

El proveedor `http` consulta `url-estado` o, si no está definida, deriva
`/public/live.json` desde `url-live-timing`. Usa un timeout de 3 segundos, no sigue
redirecciones y limita la respuesta. Ante error o JSON inválido devuelve `OFFLINE` o
`NO_DISPONIBLE`, sin inventar datos.

La respuesta pública `GET /api/public/servidores` entrega un objeto por servidor configurado. Para
la tarjeta de servidores incluye disponibilidad, modalidad/sesión, circuito, modelos de auto vistos
en la tabla live, cantidad de pilotos (`clients`), capacidad (`slots`) y los dos enlaces
configurados. El JSON live no informa el nombre oficial del campeonato ni las reglas/puntos, por lo
que esos datos deben venir del módulo de campeonatos de RaceManager y no se deducen del tipo de
sesión.
