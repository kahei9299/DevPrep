import { readFileSync } from 'node:fs'
import { resolveLessonDirSync, resolveLearnFileSync, resolveTagsFileSync, listLessonSlugs } from './contentPaths'
import path from 'node:path'

export interface LessonSection { id: string; title: string }

export interface LessonQuestion {
  id: string; sectionId: string; type: string
  stem: string; options: string[]; correctIndex: number; explanation: string
}

export interface ActiveRecallPrompt {
  id: string; sectionId: string; prompt: string; referenceAnswer: string
}

export interface LessonData {
  schemaVersion: number; id: string; title: string; difficulty: string
  domain: string; topic: string; tags: string[]
  sections: LessonSection[]; questions: LessonQuestion[]
  activeRecall: ActiveRecallPrompt[]
  relatedProblems: string[]; relatedLessons: string[]; exerciseSlugs: string[]
  references: string[]
  contentMd: string
}

export interface PathDefinition {
  title: string; description: string
  categoryOrder: string[]
  lessonsOfCategory: Record<string, string[]>
}

export function loadLessonSync(slug: string): LessonData | { error: string } {
  const dir = resolveLessonDirSync(slug)
  const jsonPath = path.join(dir, 'lesson.json')
  const mdPath = path.join(dir, 'content.md')

  let raw: string
  try {
    raw = readFileSync(jsonPath, 'utf-8')
  } catch {
    return { error: `lesson.json not found in ${dir}` }
  }

  let json: Record<string, unknown>
  try {
    json = JSON.parse(raw) as Record<string, unknown>
  } catch (e) {
    return { error: `lesson.json is not valid JSON: ${e instanceof Error ? e.message : e}` }
  }

  let contentMd: string
  try {
    contentMd = readFileSync(mdPath, 'utf-8')
  } catch {
    return { error: `content.md not found in ${dir}` }
  }

  if (!contentMd.trim()) {
    return { error: 'content.md is empty' }
  }

  return {
    schemaVersion: json.schemaVersion as number,
    id: json.id as string,
    title: json.title as string,
    difficulty: json.difficulty as string,
    domain: json.domain as string,
    topic: json.topic as string,
    tags: (json.tags ?? []) as string[],
    sections: (json.sections ?? []) as LessonSection[],
    questions: (json.questions ?? []) as LessonQuestion[],
    activeRecall: (json.activeRecall ?? []) as ActiveRecallPrompt[],
    relatedProblems: (json.relatedProblems ?? []) as string[],
    relatedLessons: (json.relatedLessons ?? []) as string[],
    exerciseSlugs: (json.exerciseSlugs ?? []) as string[],
    references: (json.references ?? []) as string[],
    contentMd,
  }
}

export function loadPathDefinitionSync(pathId: string): PathDefinition | { error: string } {
  const filePath = resolveLearnFileSync(pathId, 'pathinfo.json')
  let raw: string
  try {
    raw = readFileSync(filePath, 'utf-8')
  } catch {
    return { error: `pathinfo.json not found for path: ${pathId}` }
  }

  let json: Record<string, unknown>
  try {
    json = JSON.parse(raw) as Record<string, unknown>
  } catch (e) {
    return { error: `pathinfo.json is not valid JSON: ${e instanceof Error ? e.message : e}` }
  }

  return {
    title: json.title as string,
    description: json.description as string,
    categoryOrder: (json['category-order'] ?? []) as string[],
    lessonsOfCategory: (json['lessons-of-category'] ?? {}) as Record<string, string[]>,
  }
}

export function loadTagsSync(): string[] {
  const filePath = resolveTagsFileSync()
  try {
    const raw = readFileSync(filePath, 'utf-8')
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed as string[]
    return []
  } catch {
    return []
  }
}

export async function listAvailableLessons(): Promise<string[]> {
  return listLessonSlugs()
}
