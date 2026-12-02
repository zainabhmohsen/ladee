export type DomainErrorKind = 'validation' | 'not_found' | 'unavailable' | 'unauthorized';

/** Errors the inner layers raise; the presentation layer maps each kind to an HTTP status. */
export class DomainError extends Error {
  constructor(
    readonly kind: DomainErrorKind,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends DomainError {
  constructor(message: string) {
    super('validation', message);
  }
}

export class NotFoundError extends DomainError {
  constructor(message = 'Not found') {
    super('not_found', message);
  }
}

/** Something that exists but is switched off for now (e.g. registry call requests before they open). */
export class UnavailableError extends DomainError {
  constructor(message: string) {
    super('unavailable', message);
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = 'Wrong email or password') {
    super('unauthorized', message);
  }
}
