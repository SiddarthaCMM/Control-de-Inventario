-- Paso 13: los datos de cliente pasan del scope WARRANTY_READ al nuevo CUSTOMER_DATA_READ.

-- 1) Los dispositivos que hoy ven datos de cliente (WARRANTY_READ) conservan ese acceso,
--    excepto el backend de soporte, que nunca debe recibirlos.
UPDATE "devices"
SET "scopes" = array_append("scopes", 'CUSTOMER_DATA_READ')
WHERE 'WARRANTY_READ' = ANY("scopes")
  AND NOT ('CUSTOMER_DATA_READ' = ANY("scopes"))
  AND "name" <> 'support-backend';

-- 2) Si el dispositivo de soporte ya existe sin VEHICLE_MODEL_READ (no se podía otorgar),
--    se lo agrega, como pide el contrato (§2). Si no existe, no hace nada.
UPDATE "devices"
SET "scopes" = array_append("scopes", 'VEHICLE_MODEL_READ')
WHERE "name" = 'support-backend'
  AND NOT ('VEHICLE_MODEL_READ' = ANY("scopes"));