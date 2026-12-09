import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { completeAssessment } from '$lib/server/assessmentEngine'
import { parseJsonBody } from '$lib/server/parseRequestBody'

export const POST: RequestHandler = async ({ params, request }) => {
  const body = await parseJsonBody(request)
  if ('error' in body) return json({ error: body.error }, { status: 400 })

  const { confidence } = body as { confidence?: unknown }

  if (confidence === undefined || typeof confidence !== 'number') {
    return json({ error: 'confidence must be a number' }, { status: 400 })
  }

  let result
  try {
    result = completeAssessment(params.id, confidence)
  } catch {
    return json({ error: 'Completion failed — transaction rolled back' }, { status: 500 })
  }

  if (result.status === 'session_not_found') return json({ error: 'Session not found' }, { status: 404 })
  if (result.status === 'already_completed') return json({ status: 'already_completed', accuracy: result.accuracy, confidence: result.confidence })
  if (result.status === 'invalid_confidence') return json({ error: 'Confidence must be integer 1-5' }, { status: 400 })
  if (result.status === 'incomplete') return json({ error: 'Not all questions answered' }, { status: 400 })

  return json({ status: result.status, accuracy: result.accuracy, confidence: result.confidence })
}
