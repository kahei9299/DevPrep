import type { PageServerLoad } from './$types'
import { ensureUserContentSeeded, listPathIds } from '$lib/server/contentPaths'
import { loadPathDefinitionSync, loadLessonSync, listAvailableLessons } from '$lib/server/lessonContent'
import { getAllLessonProgress } from '$lib/server/db/lessonDao'
import { getDueReviews, getAllReviewSchedules } from '$lib/server/db/dao'

export const load: PageServerLoad = async () => {
  await ensureUserContentSeeded()

  const [pathIds, discovery] = await Promise.all([
    listPathIds(),
    listAvailableLessons(),
  ])
  const validSlugs = new Set(discovery.available)

  const progressRows = getAllLessonProgress()
  const progressMap = new Map(progressRows.map(r => [r.slug, r]))

  const dueSet = new Set(getDueReviews(undefined, 'lesson').map(r => r.slug))
  const scheduleRows = getAllReviewSchedules('lesson')
  const scheduleMap = new Map(scheduleRows.map(r => [r.slug, r.next_review]))

  const paths = pathIds.map(id => {
    const def = loadPathDefinitionSync(id)
    if ('error' in def) return null

    const topics = def.topicOrder.map(topicName => {
      const lessonSlugs = (def.lessonsOfTopic[topicName] ?? []).filter(s => validSlugs.has(s))
      const lessons = lessonSlugs.map(slug => {
        const lesson = loadLessonSync(slug)
        if ('error' in lesson) return null
        const progress = progressMap.get(slug)
        return {
          slug,
          title: lesson.title,
          difficulty: lesson.difficulty,
          completed: progress?.completed === 1,
          accuracy: progress?.accuracy ?? null,
          reviewDue: dueSet.has(slug),
          nextReview: scheduleMap.get(slug) ?? null,
        }
      }).filter(Boolean) as Array<{
        slug: string; title: string; difficulty: string
        completed: boolean; accuracy: number | null
        reviewDue: boolean; nextReview: string | null
      }>
      return { name: topicName, lessons }
    })

    const totalLessons = topics.reduce((n, t) => n + t.lessons.length, 0)
    const completedLessons = topics.reduce((n, t) => n + t.lessons.filter(l => l.completed).length, 0)
    const dueCount = topics.reduce((n, t) => n + t.lessons.filter(l => l.reviewDue).length, 0)

    return {
      id: def.id,
      title: def.title,
      description: def.description,
      topics,
      totalLessons,
      completedLessons,
      dueCount,
    }
  }).filter(Boolean) as Array<{
    id: string; title: string; description: string
    topics: Array<{
      name: string
      lessons: Array<{
        slug: string; title: string; difficulty: string
        completed: boolean; accuracy: number | null
        reviewDue: boolean; nextReview: string | null
      }>
    }>
    totalLessons: number; completedLessons: number; dueCount: number
  }>

  return { paths }
}
