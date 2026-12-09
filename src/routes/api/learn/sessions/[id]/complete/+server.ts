import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { completeAssessment } from '$lib/server/assessmentEngine'

export const POST: RequestHandler = async ({ params, request }) => {
  const body = await request.json()
  const { confidence } = body as { confidence?: number }

  if (confidence === undefined || typeof confidence !== 'number') {
    return json({ error: 'confidence must be a number' }, { status: 400 })
  }

  const result = completeAssessment(params.id, confidence)

  if (result.status === 'session_not_found') return json({ error: 'Session not found' }, { status: 404 })
  if (result.status === 'invalid_confidence') return json({ error: 'Confidence must be integer 1-5' }, { status: 400 })
  if (result.status === 'incomplete') return json({ error: 'Not all questions answered' }, { status: 400 })

  return json({ status: result.status, accuracy: result.accuracy, confidence: result.confidence })
}
