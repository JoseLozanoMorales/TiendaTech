<div align="center">

<img src="Apps/mobile/docs/assets/tiendatech-app-icon-source.png" alt="Logo de TiendaTech" width="120" />

# TiendaTech

**Sistema distribuido de comercio electrónico de componentes de computadora**

Web en React · App Android nativa · Microservicios detrás de un API Gateway · Base de datos distribuida

[![Versión](https://img.shields.io/badge/versi%C3%B3n-4.1.1-2563eb)](CITATION.cff)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-16a34a)](LICENSE)
[![Java](https://img.shields.io/badge/Java-21-f89820?logo=openjdk&logoColor=white)](services/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3%20%7C%204-6db33f?logo=springboot&logoColor=white)](services/)
[![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=black)](Apps/web/frontend/webapp/)
[![Kotlin](https://img.shields.io/badge/Kotlin-2.2-7f52ff?logo=kotlin&logoColor=white)](Apps/mobile/)
[![Python](https://img.shields.io/badge/Python-3.12-3776ab?logo=python&logoColor=white)](services/armado-ia/)
[![CockroachDB](https://img.shields.io/badge/CockroachDB-23.2-6933ff?logo=cockroachlabs&logoColor=white)](docker-compose.yml)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ed?logo=docker&logoColor=white)](docker-compose.yml)

[Arranque rápido](#-arranque-rápido) ·
[Arquitectura](#-arquitectura) ·
[Componentes](#-componentes) ·
[Pruebas](#-pruebas-y-calidad) ·
[Documentación](#-documentación) ·
[Equipo](#-equipo)

</div>

---

## 📌 Sobre el proyecto

TiendaTech es una tienda en línea de componentes de computadora construida como
**aplicación distribuida**: una web en React y un cliente Android comparten un
mismo backend de microservicios, protegido por un API Gateway con JWT y
respaldado por un clúster CockroachDB de tres nodos.

El proyecto se utiliza en octavo semestre para **Deontología Informática** y
**Gestión de la Configuración de Software**. En Deontología se trabajarán los
aspectos éticos y morales a partir de una tarea previa. El alcance de las
mejoras para Gestión de la Configuración de Software está por definir.

### ✨ Funcionalidades

| | Funcionalidad | Web | Android |
|---|---|:---:|:---:|
| 🛍️ | Catálogo con categorías y detalle de producto | ✅ | ✅ |
| 🛒 | Carrito de compras y checkout | ✅ | ✅ |
| 📦 | Seguimiento de pedidos y facturas | ✅ | ✅ |
| 👤 | Registro, inicio de sesión y recuperación de cuenta | ✅ | ✅ |
| 🧩 | Armador de PC con verificación de compatibilidad | ✅ | — |
| 🤖 | Explicaciones del armado con IA | ✅ | — |
| 📷 | Escáner de códigos de barras | — | ✅ |
| 🔔 | Notificaciones de estado de pedido | — | ✅ |
| 🛠️ | Paneles de administrador y trabajador | ✅ | — |

---

## 🚀 Arranque rápido

**Requisitos:** Docker y Docker Compose.

```sh
# 1. Copiar la configuración de ejemplo y completar los valores
cp .env.example .env

# 2. Construir y levantar todo el sistema
docker compose up -d --build

# 3. Comprobar que está arriba
docker compose ps
curl --fail http://localhost:8180/actuator/health
```

La web y la API quedan en **<http://localhost:8180/>**. Compose inicia un clúster
local CockroachDB de tres nodos y cada microservicio aplica sus migraciones
Flyway al arrancar.

Para probar el checkout sobre una base recién creada, carga los
[datos de provincias, ciudades y métodos de pago](docs/db/seed-ecuador-mobile-checkout.sql)
y prepara un catálogo con existencias. Los scripts de datos de prueba están en
[docs/db](docs/db/).

### Servicios locales

| Servicio | Dirección |
|---|---|
| Web y API Gateway | <http://localhost:8180> |
| Prometheus | <http://localhost:9090> |
| Grafana | <http://localhost:3000> |
| Jaeger (trazas) | <http://localhost:16686> |
| Consola de CockroachDB | <http://localhost:8088> |

---

## 🏗️ Arquitectura

<div align="center">
<img src="docs/diagrams/tiendatech-c4-l2.drawio.png" alt="Diagrama C4 de contenedores de TiendaTech" width="850" />
<br/>
<sub>Diagrama C4 nivel 2 · más diagramas en <a href="docs/diagrams/">docs/diagrams</a></sub>
</div>

```mermaid
flowchart LR
    web[Web React] --> gw
    app[App Android] --> gw
    gw[API Gateway<br/>Spring + JWT]
    gw --> usuarios[Usuarios]
    gw --> productos[Productos]
    gw --> inventario[Inventario]
    gw --> pedidos[Pedidos]
    gw --> ventas[Ventas]
    gw --> ordenes[Órdenes a proveedores]
    gw --> armado[Armado IA<br/>FastAPI]
    pedidos -- gRPC --> inventario
    usuarios & productos & inventario & pedidos & ventas & ordenes --> db[(CockroachDB<br/>3 nodos)]
```

Las decisiones de diseño están registradas como ADR en [docs/adr](docs/adr/):
microservicios, API Gateway, patrón JWT, fragmentación de pedidos y catálogo,
consenso Raft, patrones GoF y el motor de compatibilidad.

---

## 🧰 Tecnologías

| Capa | Tecnologías |
|---|---|
| **Web** | React 18, TypeScript, Vite, Vitest |
| **Android** | Kotlin, Jetpack Compose, Hilt, Room, CameraX (API 26+) |
| **Backend** | Java 21, Spring Boot, Flyway, gRPC |
| **Asistente de armado** | Python 3.12, FastAPI, Pydantic |
| **Datos** | CockroachDB (clúster de 3 nodos) |
| **Observabilidad** | Prometheus, Grafana, Jaeger, Grafana Alloy, OpenTelemetry |
| **Infraestructura** | Docker Compose, Caddy, GitHub Actions |

---

## 📂 Componentes

| Ruta | Contenido |
|---|---|
| [Apps/web/frontend](Apps/web/frontend/) | Aplicación React y API Gateway Spring. |
| [Apps/mobile](Apps/mobile/) | Cliente Android en Kotlin y Jetpack Compose. |
| [services](services/) | Usuarios, Productos, Inventario, Pedidos, Órdenes a Proveedores, Ventas y el asistente de armado. |
| [contracts](contracts/) | Contrato gRPC de reservas entre Inventario y Pedidos. |
| [docs](docs/) | Arquitectura, API, base de datos y guías de operación. |
| [ops/observability](ops/observability/) | Configuración de monitoreo y trazas. |
| [tests](tests/) | Pruebas de contrato, E2E web y carga. |
| [release](release/) | APK firmado, checksums y firma de distribución. |

<details>
<summary><b>Ver los microservicios</b></summary>

| Servicio | Carpeta | Tecnología |
|---|---|---|
| Usuarios | [services/usuarios](services/usuarios/) | Spring Boot |
| Productos | [services/productos-service](services/productos-service/) | Spring Boot |
| Inventario | [services/inventario-service](services/inventario-service/) | Spring Boot + gRPC |
| Pedidos | [services/pedidos-service](services/pedidos-service/) | Spring Boot + gRPC |
| Ventas | [services/ventas-service](services/ventas-service/) | Spring Boot |
| Órdenes a proveedores | [services/ordenes-proveedores-service](services/ordenes-proveedores-service/) | Spring Boot |
| Armado IA | [services/armado-ia](services/armado-ia/) | Python + FastAPI |

</details>

---

## 🧪 Pruebas y calidad

| Tipo | Dónde |
|---|---|
| Unitarias e integración (Java) | `src/test` de cada servicio |
| Unitarias (React) | [Apps/web/frontend/webapp/tests](Apps/web/frontend/webapp/tests/) |
| Unitarias e instrumentadas (Android) | [Apps/mobile/app/src](Apps/mobile/app/src/) |
| Asistente de armado (Python) | [services/armado-ia/tests](services/armado-ia/tests/) |
| Contrato (Pact) | [tests/contract](tests/contract/) |
| E2E web (Playwright) | [tests/e2e-web](tests/e2e-web/) |
| Carga (Locust) | [tests/load](tests/load/) |

[GitHub Actions](.github/workflows/) ejecuta las verificaciones técnicas
(compilación, pruebas, cobertura e integridad de datos). La publicación de
imágenes y el despliegue se activan manualmente.

---

## 📦 Compilación y despliegue

- 📱 [Código de Android](Apps/mobile/) e [instalación del APK publicado](release/README.md).
- ☁️ [Despliegue en EC2](docs/despliegue-ec2.md) con `docker-compose.prod.yml` y Caddy.
- ⚠️ El servidor anterior fue retirado: el workflow de despliegue requiere configurar un nuevo destino antes de utilizarse.

---

## 📚 Documentación

| Tema | Enlace |
|---|---|
| Decisiones de arquitectura (ADR) | [docs/adr](docs/adr/) |
| Especificación de la API (OpenAPI) | [docs/api](docs/api/) |
| Esquema y datos de la base | [docs/db](docs/db/) |
| Diagramas C4, despliegue y base de datos | [docs/diagrams](docs/diagrams/) |
| Alcance de la app móvil | [docs/alcance-aplicacion-movil.md](docs/alcance-aplicacion-movil.md) |
| Migración a base distribuida | [docs/migracion-base-distribuida.md](docs/migracion-base-distribuida.md) |

---

## 👥 Equipo

| Integrante | Usuario Git |
|---|---|
| Jhinson Stalyn Aucatoma Celorio | [`JhinsonAucatoma`](https://github.com/JhinsonAucatoma) |
| Jeremy Ruperto Gaibor Rodríguez | [`JeremyGaibor`](https://github.com/JeremyGaibor) |
| Andy Paul Sánchez Pilaloa | [`AndySanchez2004`](https://github.com/AndySanchez2004) |
| José Alejandro Lozano Morales | [`JoseLozanoMorales`](https://github.com/JoseLozanoMorales) |

---

## 📄 Licencia y cita

Distribuido bajo la [licencia MIT](LICENSE). Si utilizas este software o sus
artefactos, cítalo con los datos de [CITATION.cff](CITATION.cff).
