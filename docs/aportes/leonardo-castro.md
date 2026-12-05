# Aporte de Leonardo Castro

- **Integrante:** Castro López Pedro Leonardo (`LEO23as`)
- **Rama:** `docs/aporte-leonardo-castro`

## Sincronización realizada

1. `git rev-parse HEAD` → `43390de0e9a631812288afe6e23e21191fca9bbd` (HEAD inicial).
2. `git fetch origin` actualizó `origin/main` a `02672f4` sin modificar mi rama local; `git status` indicó 6 commits por detrás.
3. `git pull --ff-only origin main` avanzó mi rama por fast-forward a `02672f465d98bcd7d989f27b826bc275c7b3317a`.
4. Verifiqué que `docs/aportes/` contiene los aportes de Andy Sánchez y Jeremy Gaibor.

## Fetch frente a pull

`git fetch` descarga los commits del remoto y actualiza `origin/main`, pero no cambia mi rama ni mis archivos. `git pull` hace un fetch y además integra esos cambios en mi rama actual, moviendo el HEAD.