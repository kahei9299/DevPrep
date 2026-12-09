export async function parseJsonBody(request: Request): Promise<Record<string, unknown> | { error: string }> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return { error: 'Invalid JSON in request body' }
  }
  if (raw === null || raw === undefined || typeof raw !== 'object' || Array.isArray(raw)) {
    return { error: 'Request body must be a JSON object' }
  }
  return raw as Record<string, unknown>
}
