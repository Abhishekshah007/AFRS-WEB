type LogContext = Record<string, unknown>

/** Some libraries (Cloudinary) reject with plain objects, which String() prints as "[object Object]". */
function errorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String(error.message)
  }
  return String(error)
}

/** Structured server-side logging for CMS and app errors. */
export function logCmsError(scope: string, error: unknown, context?: LogContext): void {
  const message = errorMessage(error)
  const payload = {
    scope,
    message,
    ...(context || {}),
    ...(error instanceof Error && error.stack ? { stack: error.stack } : {}),
  }

  console.error(`[cms:${scope}]`, payload)
}

export function logClientError(scope: string, error: unknown, context?: LogContext): void {
  const message = errorMessage(error)
  console.error(`[client:${scope}]`, { message, ...(context || {}) })
}
