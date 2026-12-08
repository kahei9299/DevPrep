import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { getSubmissions, getSubmission, getSubmissionCount, recordSubmission, setSolved } from '$lib/server/db/dao'

export const GET: RequestHandler = async ({ url }) => {
  const slug = url.searchParams.get('slug')
  const id = url.searchParams.get('id')

  if (id) {
    const submission = getSubmission(Number(id))
    if (!submission) return json({ error: 'Not found' }, { status: 404 })
    return json(submission)
  }

  if (!slug) return json({ error: 'slug required' }, { status: 400 })
  const limit = Math.min(Number(url.searchParams.get('limit')) || 50, 200)
  const offset = Number(url.searchParams.get('offset')) || 0
  return json({
    submissions: getSubmissions(slug, limit, offset),
    total: getSubmissionCount(slug)
  })
}

export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json()
  const { slug, language, code, verdict, total_tests, passed_tests, execution_ms, memory_kb } = body
  if (!slug || !language || typeof code !== 'string' || !verdict) {
    return json({ error: 'slug, language, code, and verdict required' }, { status: 400 })
  }

  const validVerdicts = ['accepted', 'wrong_answer', 'compilation_error', 'runtime_error', 'timeout']
  if (!validVerdicts.includes(verdict)) {
    return json({ error: `Invalid verdict: ${verdict}` }, { status: 400 })
  }

  const id = recordSubmission({
    slug,
    language,
    code,
    is_run: false,
    verdict,
    total_tests: total_tests ?? null,
    passed_tests: passed_tests ?? null,
    execution_ms: execution_ms ?? null,
    memory_kb: memory_kb ?? null,
  })

  // Auto-update progress when accepted
  if (verdict === 'accepted') {
    setSolved(slug, language, true)
  }

  return json({ id })
}
