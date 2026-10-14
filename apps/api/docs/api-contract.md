Contrato API — Inventario Refaccionaria
Convenciones
Éxito: { "success": true, "data": ... }
Error: { "statusCode": 400, "code": "VALIDATION_ERROR", "message": "Mensaje para usuario", "details": null, "requestId": "uuid" }
Paginación: ?page=1&limit=20 y respuesta { "data": [...], "meta": { "page": 1, "limit": 20, "total": 100, "totalPages": 5 } }
Idempotencia: En peticiones POST/PUT de movimientos, se envía el header Idempotency-Key (UUID).
Autenticación
Web: Authorization: Bearer <accessToken>
Dispositivo: Authorization: Device <credential>
Endpoints Núcleo
Método	Ruta	Autenticación	Descripción
GET	/health	Ninguna	Verifica estado del servidor.
GET	/dashboard/summary	ADMIN, OPERATOR	Resumen del dashboard (API-14).
POST	/auth/login	Ninguna	Inicio de sesión web (API-05).