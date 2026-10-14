
import * as Joi from 'joi';

export default Joi.object({
  PORT: Joi.number().port().default(3000),

  DATABASE_URL: Joi.string().required(),

  JWT_SECRET: Joi.string().required(),

  CORS_ORIGINS: Joi.string().default('*'),

  SUPERADMIN_EMAIL: Joi.string().email().required(),

  SUPERADMIN_PASSWORD: Joi.string().min(8).required(),
});
