# Aporte de Andy Paúl Sánchez Pilaloa

**Actividad:** G2 Repositorio compartido: clonación y sincronización con el remoto
**Rama:** docs/aporte-andy-sanchez

## Sincronización realizada

| Paso | Comando | HEAD local |
|------|---------|------------|
| Estado inicial | `git rev-parse HEAD` | 5c17093 |
| Después de fetch | `git fetch origin` | 5c17093 (sin cambios; origin/main pasó a f9829d9) |
| Después de pull | `git pull origin main` | f9829d9 (fast-forward, 6 commits integrados) |

## Fetch frente a pull

- **git fetch** descarga los commits del remoto y actualiza las referencias remotas
  (`origin/main`), pero no modifica la rama local ni los archivos de trabajo.
- **git pull** ejecuta un fetch y luego integra esos cambios en la rama actual
  (merge o fast-forward), por lo que el HEAD local avanza.