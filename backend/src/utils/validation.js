import { badRequest } from '../http/errors.js';

export function requireFields(body, fields) {
  const missing = fields.filter((field) => !body[field]);

  if (missing.length > 0) {
    throw badRequest(`Campos obrigatorios ausentes: ${missing.join(', ')}.`);
  }
}
