import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { ensureUserContentSeeded, listPathIds } from '$lib/server/contentPaths'
import { loadPathDefinitionSync, loadLessonSync, listAvailableLessons } from '$lib/server/lessonContent'

export const GET: RequestHandler = async () => {
  await ensureUserContentSeeded()

  const discovery = await listAvailableLessons()
  const validSlugs = new Set(discovery.available)

  const pathIds = await listPathIds()
  const lessons: Array<{ slug: string; title: string; tags: string[]; pathId: string; topic: string; difficulty: string }> = []

  for (const pid of pathIds) {
    const def = loadPathDefinitionSync(pid)
    if ('error' in def) continue
    for (const [topicName, slugs] of Object.entries(def.lessonsOfTopic)) {
      for (const slug of slugs) {
        if (!validSlugs.has(slug)) continue
        const lesson = loadLessonSync(slug)
        if ('error' in lesson) continue
        lessons.push({
          slug,
          title: lesson.title,
          tags: lesson.tags,
          pathId: pid,
          topic: topicName,
          difficulty: lesson.difficulty,
        })
      }
    }
  }

  return json({ lessons })
}
