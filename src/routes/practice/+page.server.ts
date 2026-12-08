import {
  discoverCourses,
  loadMergedProblemSummaries,
  orderProblemsForCourse
} from '$lib/server/courseCatalog'
import {
  ensureUserContentSeeded,
  getBundledCoursesDir,
  getBundledProblemsDir,
  getCoursesDir,
  getProblemsDir
} from '$lib/server/contentPaths'
import { getAllProgress } from '$lib/server/db/dao'
import { existsSync } from 'node:fs'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async () => {
  await ensureUserContentSeeded()
  const coursesDir = existsSync(getCoursesDir()) ? getCoursesDir() : getBundledCoursesDir()
  const courses = await discoverCourses(coursesDir)
  const allProblems = await loadMergedProblemSummaries(getProblemsDir(), getBundledProblemsDir())
  const progress = getAllProgress()

  const courseData = courses
    .filter(c => c.id !== 'leetcode-1000')
    .map(c => {
      const ordered = orderProblemsForCourse(c.info, allProblems)
      const total = ordered.length
      const solved = ordered.filter(p => progress[p.id]).length
      return {
        id: c.id,
        title: c.info.title,
        total,
        solved,
        categories: [...new Set(ordered.map(p => p.category).filter(Boolean))] as string[]
      }
    })

  return { courses: courseData, progress }
}
