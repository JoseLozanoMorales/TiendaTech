## Descripción

<!-- Qué cambia y por qué. Si cierra un issue, escribe: Closes #número -->

## Tipo de cambio

- [ ] `feat`: nueva funcionalidad
- [ ] `fix`: corrección de un error
- [ ] `docs`: solo documentación
- [ ] `ci`: workflows de GitHub Actions
- [ ] `chore`: mantenimiento, configuración o limpieza

## Sincronización con `main`

Antes de abrir el PR ejecuté `git fetch origin` y actualicé mi rama con `main`.

| Dato | Hash |
|---|---|
| `origin/main` al crear la rama | |
| Último commit de esta rama | |

## Verificación

- [ ] Los commits usan el prefijo del tipo de cambio (`docs: ...`, `fix: ...`).
- [ ] No incluyo `.env`, credenciales, cookies, logs ni archivos bloqueados por `.gitignore`.
- [ ] Si toqué la web: `npm run lint` y `npm test` pasan en `Apps/web/frontend/webapp`.
- [ ] Si toqué un microservicio: sus pruebas pasan localmente.
- [ ] El workflow **CI** queda en verde en este PR.
- [ ] Actualicé la documentación afectada (`README.md`, `docs/`).

## Evidencias

<!-- Capturas, salida de comandos o enlaces que respalden el cambio. -->
