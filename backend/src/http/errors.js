export class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function badRequest(message) {
  return new HttpError(400, message);
}

export function unauthorized(message = 'Credenciais invalidas.') {
  return new HttpError(401, message);
}

export function forbidden(message = 'Acesso negado.') {
  return new HttpError(403, message);
}
