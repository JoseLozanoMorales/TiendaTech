# TiendaTech

TiendaTech es una aplicación distribuida de comercio electrónico con una web en React,
un cliente Android y un backend compartido detrás de un API Gateway.

El proyecto se utiliza en octavo semestre para Deontología Informática y
Gestión de la Configuración de Software. En Deontología se trabajarán los
aspectos éticos y morales a partir de una tarea previa. El alcance de las
mejoras para Gestión de la Configuración de Software está por definir.

## Arranque local

Con Docker y Docker Compose, copia `.env.example` a `.env` y completa los valores
de ejemplo. Luego ejecuta desde la raíz:

```sh
docker compose up -d --build
docker compose ps
curl --fail http://localhost:8180/actuator/health
```

La web y la API se publican en `http://localhost:8180/`. Compose inicia un
clúster local CockroachDB de tres nodos. Cada microservicio aplica sus
migraciones Flyway al arrancar.

Para probar el checkout sobre una base recién creada, carga los
[datos de provincias, ciudades y métodos de pago](docs/db/seed-ecuador-mobile-checkout.sql)
y prepara un catálogo con existencias. Los scripts de datos de prueba están en
[docs/db](docs/db/).

## Componentes

| Ruta | Contenido |
|---|---|
| [Apps/web/frontend](Apps/web/frontend/) | Aplicación React y API Gateway Spring. |
| [Apps/mobile](Apps/mobile/) | Cliente Android en Kotlin y Jetpack Compose. |
| [services](services/) | Usuarios, Productos, Inventario, Pedidos, Órdenes a Proveedores, Ventas y el asistente de armado. |
| [contracts](contracts/) | Contrato gRPC de reservas entre Inventario y Pedidos. |
| [docs](docs/) | Arquitectura, API, base de datos y guías de operación. |
| [ops/observability](ops/observability/) | Configuración de monitoreo y trazas. |
| [tests](tests/) | Pruebas de contrato, E2E web y carga. |

## Compilación y despliegue

- [Código de Android](Apps/mobile/) e [instalación del APK publicado](release/README.md).
- [Despliegue en EC2](docs/despliegue-ec2.md) con `docker-compose.prod.yml` y Caddy.
- [GitHub Actions](.github/workflows/) ejecuta las verificaciones técnicas. La publicación de imágenes y el despliegue se activan manualmente. El servidor anterior fue retirado y el workflow de despliegue requiere configurar un nuevo destino antes de utilizarse.

## Equipo

| Integrante | Usuario Git |
|---|---|
| Jhinson Stalyn Aucatoma Celorio | `JhinsonAucatoma` |
| Jeremy Ruperto Gaibor Rodríguez | `JeremyGaibor` |
| Andy Paul Sánchez Pilaloa | `AndySanchez2004` |
| José Alejandro Lozano Morales | `JoseLozanoMorales` |
| Castro Lopez Pedro Leonardo | `LEO23as` |
