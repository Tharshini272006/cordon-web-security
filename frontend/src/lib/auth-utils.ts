export function getAuthErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message
  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") return error.message
  return "Something went wrong. Please try again."
}

export function safeInternalPath(path: string | null, fallback = "/app/dashboard") {
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return fallback
  try {
    const parsed = new URL(path, window.location.origin)
    return parsed.origin === window.location.origin ? `${parsed.pathname}${parsed.search}${parsed.hash}` : fallback
  } catch {
    return fallback
  }
}