export class DomainError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "VALIDATION_ERROR"
      | "NOT_FOUND"
      | "FORBIDDEN"
      | "CONFLICT"
      | "UNAUTHORIZED" = "VALIDATION_ERROR",
  ) {
    super(message);
    this.name = "DomainError";
  }
}
