import validationSchema from './validation';

const base = {
  DATABASE_URL: 'postgresql://user:password@localhost:5432/inventario',
  JWT_SECRET: 'secreto-de-prueba',
  SUPERADMIN_EMAIL: 'admin@prueba.com',
  SUPERADMIN_PASSWORD: '12345678',
};

function validate(corsOrigins?: string) {
  return validationSchema.validate(
    { ...base, ...(corsOrigins === undefined ? {} : { CORS_ORIGINS: corsOrigins }) },
    { allowUnknown: true, abortEarly: false },
  );
}

describe('validación de CORS_ORIGINS', () => {
  it('acepta uno o varios orígenes exactos', () => {
    expect(validate('http://localhost:5173').error).toBeUndefined();
    expect(
      validate('https://soporte.ejemplo.com, https://inventario.ejemplo.com').error,
    ).toBeUndefined();
  });

  it('rechaza cuando falta la variable', () => {
    expect(validate().error).toBeDefined();
  });

  it('rechaza el comodín "*"', () => {
    const { error } = validate('*');
    expect(error).toBeDefined();
    expect(error?.message).toContain('comodines');
  });

  it('rechaza comodines dentro de la lista', () => {
    expect(validate('https://soporte.ejemplo.com,*').error).toBeDefined();
    expect(validate('https://*.ejemplo.com').error).toBeDefined();
  });

  it('rechaza valores que no son orígenes exactos', () => {
    expect(validate('soporte.ejemplo.com').error).toBeDefined();
    expect(validate('https://soporte.ejemplo.com/').error).toBeDefined();
    expect(validate('https://soporte.ejemplo.com/app').error).toBeDefined();
    expect(validate('ftp://soporte.ejemplo.com').error).toBeDefined();
  });

  it('rechaza una lista vacía de orígenes', () => {
    expect(validate(' , ').error).toBeDefined();
  });
});