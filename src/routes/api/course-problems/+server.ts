import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import {
  discoverCourses,
  loadMergedProblemSummaries,
  orderProblemsForCourse,
  selectCourse
} from '$lib/server/courseCatalog'
import {
  ensureUserContentSeeded,
  getBundledCoursesDir,
  getBundledProblemsDir,
  getCoursesDir,
  getProblemsDir
} from '$lib/server/contentPaths'
import { existsSync } from 'node:fs'

const COURSE_ID_PATTERN = /^[a-z0-9][a-z0-9_-]*$/i

export const GET: RequestHandler = async ({ url }) => {
  const courseId = (url.searchParams.get('course') ?? '').trim()
  if (!COURSE_ID_PATTERN.test(courseId)) {
    return json({ error: 'Expected ?course=<id>' }, { status: 400 })
  }
  await ensureUserContentSeeded()
  const coursesDir = existsSync(getCoursesDir()) ? getCoursesDir() : getBundledCoursesDir()
  const courses = await discoverCourses(coursesDir)
  const course = selectCourse(courses, courseId)
  if (!course) return json({ error: `Unknown course '${courseId}'` }, { status: 404 })

  const allProblems = await loadMergedProblemSummaries(getProblemsDir(), getBundledProblemsDir())
  const ordered = orderProblemsForCourse(course.info, allProblems)

  return json({
    course: course.id,
    title: course.info.title,
    problems: ordered.map(p => ({ id: p.id, title: p.title, difficulty: p.difficulty, category: p.category }))
  })
}
