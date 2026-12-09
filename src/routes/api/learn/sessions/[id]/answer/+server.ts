import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { submitAnswer } from '$lib/server/assessmentEngine'
import { parseJsonBody } from '$lib/server/parseRequestBody'

export const POST: RequestHandler = async ({ params, request }) => {
  const body = await parseJsonBody(request)
  if ('error' in body) return json({ error: body.error }, { status: 400 })

  const { questionId, selected } = body as { questionId?: unknown; selected?: unknown }

  if (!questionId || typeof questionId !== 'string') {
    return json({ error: 'questionId is required' }, { status: 400 })
  }
  if (selected === undefined || typeof selected !== 'number') {
    return json({ error: 'selected must be a number' }, { status: 400 })
  }

  const result = submitAnswer(params.id, questionId, selected)

  if (result.status === 'session_not_found') return json({ error: 'Session not found' }, { status: 404 })
  if (result.status === 'session_completed') return json({ error: 'Session already completed' }, { status: 409 })
  if (result.status === 'invalid_question') return json({ error: 'Question not found in session' }, { status: 400 })
  if (result.status === 'invalid_selected') return json({ error: 'Selected index out of range' }, { status: 400 })
  if (result.status === 'conflict') return json({ error: 'Answer already recorded with different selection' }, { status: 409 })

  return json({ status: result.status, correct: result.correct, correctIndex: result.correctIndex, explanation: result.explanation })
}
