# Componentes adicionales para la exposición

## Servicio de logística en Python

En una terminal, desde la raíz del proyecto:

```powershell
cd radiocafe-logistica
python app.py
```

El servicio escucha únicamente en `127.0.0.1:8091`. Con el backend y frontend iniciados, entrar como administrador a Logística y pulsar «Analizar reposición». Spring Boot reúne el stock y las cantidades de pedidos no cancelados de los últimos siete días, y envía solo esos datos al servicio. La regla sugiere reponer hasta cubrir la demanda de siete días con un mínimo de cinco unidades. No efectúa compras ni cambia stock. Se puede probar con `python -m unittest -v`.

El agente de reposición del backend consulta este servicio automáticamente cada cinco minutos y envía una notificación al administrador cuando hay una recomendación nueva o distinta. No efectúa compras ni altera el inventario. El estado de deduplicación se mantiene en memoria: al reiniciar el backend puede volver a notificar. No mide consumo de ingredientes. Se activa con `APP_RESTOCK_AGENT_ENABLED=true`; `iniciar-postgres.ps1` ya lo configura. Si el servicio Python no está disponible, el agente vuelve a intentar en el siguiente ciclo.

## Ejemplo JWT

La aplicación web sigue utilizando sesiones y CSRF. Como demostración separada, una cuenta autenticada puede solicitar `POST /api/v1/token-demo/token` con su sesión y token CSRF. La respuesta devuelve un JWT HS256 de 15 minutos. `GET /api/v1/token-demo/me` acepta `Authorization: Bearer <token>` y verifica firma, vencimiento, cuenta activa y versión de seguridad antes de devolver la cuenta. La clave se genera al iniciar el backend: todos los tokens caducan al reiniciarlo. El token no sustituye la sesión ni autoriza las demás rutas.

Para una instalación de producción se necesitarían una clave persistente gestionada de forma segura, HTTPS y un diseño de emisión y revocación adecuado.

## Reporte con servlet y JSP

Desde la raíz del proyecto ejecutar en otra terminal `./iniciar-reporte-jsp.ps1`. En el panel del administrador pulsar «Abrir reporte JSP»; el backend emite un token temporal, el servlet valida el acceso consultando Spring Boot y la JSP muestra el resumen diario, semanal o mensual. El reporte incluye pedidos no cancelados por fecha de registro y sus importes; estos no equivalen a cobros reales. El servicio JSP escucha en `127.0.0.1:8092` y debe ejecutarse en la misma máquina. El navegador debe permitir ventanas emergentes. Tras 15 minutos o un reinicio del backend, abrirlo nuevamente desde el panel.

El sistema conserva una aplicación principal monolítica en Spring Boot más un microservicio de logística separado en Python y una aplicación JSP independiente. Es una demostración local, no un despliegue listo para producción.
