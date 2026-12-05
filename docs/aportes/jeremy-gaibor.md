# Cómo revisar el estado de TiendaTech

Después de levantar el proyecto, ejecuta estos comandos desde la carpeta raíz de TiendaTech.

1. Ejecuta `docker compose ps -a` para ver el estado de los contenedores. Si alguno aparece como `Exited` o `Restarting`, identifica el nombre del servicio.
2. Ejecuta `docker compose logs --tail=50 NOMBRE_DEL_SERVICIO` para revisar sus últimos mensajes. Reemplaza `NOMBRE_DEL_SERVICIO` por el nombre que viste en el paso anterior.
3. Comprueba que el API Gateway responde con este comando:

   ```bash
   curl --fail http://localhost:8180/actuator/health
   ```