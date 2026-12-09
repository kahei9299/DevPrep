import { readFileSync, existsSync } from 'node:fs'
import { resolveLessonDirSync, resolveLearnFileSync, resolveTagsFileSync, listLessonSlugs } from './contentPaths'
import { isSafeSegment } from './contentPaths'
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
  id: string; title: string; description: string
  topicOrder: string[]
  lessonsOfTopic: Record<string, string[]>
}

function str(v: unknown, field: string): string | { error: string } {
  if (typeof v !== 'string') return { error: `${field} must be a string` }
  return v
}

function strNonEmpty(v: unknown, field: string): string | { error: string } {
  if (typeof v !== 'string' || !v.trim()) return { error: `${field} must be a non-empty string` }
  return v
}

function strArr(v: unknown, field: string): string[] | { error: string } {
  if (!Array.isArray(v)) return { error: `${field} must be an array` }
  for (let i = 0; i < v.length; i++) {
    if (typeof v[i] !== 'string') return { error: `${field}[${i}] must be a string` }
  }
  return v as string[]
}

function validateLessonJson(raw: unknown): LessonData | { error: string } {
  if (raw === null || raw === undefined || typeof raw !== 'object' || Array.isArray(raw)) {
    return { error: 'lesson.json root must be a JSON object' }
  }
  const j = raw as Record<string, unknown>

  if (typeof j.schemaVersion !== 'number' || !Number.isInteger(j.schemaVersion)) return { error: 'schemaVersion must be an integer' }
  const id = strNonEmpty(j.id, 'id'); if (typeof id === 'object') return id
  const title = strNonEmpty(j.title, 'title'); if (typeof title === 'object') return title
  const difficulty = strNonEmpty(j.difficulty, 'difficulty'); if (typeof difficulty === 'object') return difficulty
  const domain = strNonEmpty(j.domain, 'domain'); if (typeof domain === 'object') return domain
  const topic = strNonEmpty(j.topic, 'topic'); if (typeof topic === 'object') return topic
  const tags = strArr(j.tags, 'tags'); if ('error' in tags) return tags
  const references = strArr(j.references, 'references'); if ('error' in references) return references
  const relatedProblems = strArr(j.relatedProblems ?? [], 'relatedProblems'); if ('error' in relatedProblems) return relatedProblems
  const relatedLessons = strArr(j.relatedLessons ?? [], 'relatedLessons'); if ('error' in relatedLessons) return relatedLessons
  const exerciseSlugs = strArr(j.exerciseSlugs ?? [], 'exerciseSlugs'); if ('error' in exerciseSlugs) return exerciseSlugs

  if (!Array.isArray(j.sections)) return { error: 'sections must be an array' }
  const sections: LessonSection[] = []
  for (let i = 0; i < j.sections.length; i++) {
    const s = j.sections[i]
    if (!s || typeof s !== 'object' || Array.isArray(s)) return { error: `sections[${i}] must be an object` }
    const so = s as Record<string, unknown>
    const sid = strNonEmpty(so.id, `sections[${i}].id`); if (typeof sid === 'object') return sid
    const st = strNonEmpty(so.title, `sections[${i}].title`); if (typeof st === 'object') return st
    sections.push({ id: sid, title: st })
  }

  if (!Array.isArray(j.questions)) return { error: 'questions must be an array' }
  const questions: LessonQuestion[] = []
  for (let i = 0; i < j.questions.length; i++) {
    const q = j.questions[i]
    if (!q || typeof q !== 'object' || Array.isArray(q)) return { error: `questions[${i}] must be an object` }
    const qo = q as Record<string, unknown>
    const qid = strNonEmpty(qo.id, `questions[${i}].id`); if (typeof qid === 'object') return qid
    const qsec = str(qo.sectionId, `questions[${i}].sectionId`); if (typeof qsec === 'object') return qsec
    const qtype = str(qo.type, `questions[${i}].type`); if (typeof qtype === 'object') return qtype
    const qstem = str(qo.stem, `questions[${i}].stem`); if (typeof qstem === 'object') return qstem
    const qexpl = str(qo.explanation, `questions[${i}].explanation`); if (typeof qexpl === 'object') return qexpl
    if (!Array.isArray(qo.options)) return { error: `questions[${i}].options must be an array` }
    for (let oi = 0; oi < (qo.options as unknown[]).length; oi++) {
      if (typeof (qo.options as unknown[])[oi] !== 'string') return { error: `questions[${i}].options[${oi}] must be a string` }
    }
    if (typeof qo.correctIndex !== 'number' || !Number.isInteger(qo.correctIndex)) return { error: `questions[${i}].correctIndex must be an integer` }
    questions.push({
      id: qid, sectionId: qsec, type: qtype,
      stem: qstem, options: qo.options as string[], correctIndex: qo.correctIndex as number, explanation: qexpl
    })
  }

  if (!Array.isArray(j.activeRecall)) return { error: 'activeRecall must be an array' }
  const activeRecall: ActiveRecallPrompt[] = []
  for (let i = 0; i < j.activeRecall.length; i++) {
    const ar = j.activeRecall[i]
    if (!ar || typeof ar !== 'object' || Array.isArray(ar)) return { error: `activeRecall[${i}] must be an object` }
    const aro = ar as Record<string, unknown>
    const arid = strNonEmpty(aro.id, `activeRecall[${i}].id`); if (typeof arid === 'object') return arid
    const arsec = str(aro.sectionId, `activeRecall[${i}].sectionId`); if (typeof arsec === 'object') return arsec
    const arp = str(aro.prompt, `activeRecall[${i}].prompt`); if (typeof arp === 'object') return arp
    const arra = str(aro.referenceAnswer, `activeRecall[${i}].referenceAnswer`); if (typeof arra === 'object') return arra
    activeRecall.push({ id: arid, sectionId: arsec, prompt: arp, referenceAnswer: arra })
  }

  return {
    schemaVersion: j.schemaVersion as number,
    id, title, difficulty, domain, topic, tags, references,
    sections, questions, activeRecall,
    relatedProblems, relatedLessons, exerciseSlugs,
    contentMd: ''
  }
}

export function loadLessonSync(slug: string): LessonData | { error: string } {
  if (!isSafeSegment(slug)) throw new Error(`Invalid lesson ID: ${slug}`)
  const dir = resolveLessonDirSync(slug)
  const jsonPath = path.join(dir, 'lesson.json')
  const mdPath = path.join(dir, 'content.md')

  let raw: string
  try {
    raw = readFileSync(jsonPath, 'utf-8')
  } catch {
    return { error: `lesson.json not found in ${dir}` }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (e) {
    return { error: `lesson.json is not valid JSON: ${e instanceof Error ? e.message : e}` }
  }

  const result = validateLessonJson(parsed)
  if ('error' in result) return result

  let contentMd: string
  try {
    contentMd = readFileSync(mdPath, 'utf-8')
  } catch {
    return { error: `content.md not found in ${dir}` }
  }
  if (!contentMd.trim()) return { error: 'content.md is empty' }

  return { ...result, contentMd }
}

export function loadPathDefinitionSync(pathId: string): PathDefinition | { error: string } {
  if (!isSafeSegment(pathId)) throw new Error(`Invalid path ID: ${pathId}`)
  const filePath = resolveLearnFileSync(pathId, 'pathinfo.json')
  let raw: string
  try {
    raw = readFileSync(filePath, 'utf-8')
  } catch {
    return { error: `pathinfo.json not found for path: ${pathId}` }
  }

  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch (e) {
    return { error: `pathinfo.json is not valid JSON: ${e instanceof Error ? e.message : e}` }
  }

  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    return { error: 'pathinfo.json root must be a JSON object' }
  }
  const j = json as Record<string, unknown>

  return {
    id: (typeof j.id === 'string' ? j.id : pathId),
    title: typeof j.title === 'string' ? j.title : '',
    description: typeof j.description === 'string' ? j.description : '',
    topicOrder: Array.isArray(j['topic-order']) ? (j['topic-order'] as string[]) : [],
    lessonsOfTopic: (j['lessons-of-topic'] && typeof j['lessons-of-topic'] === 'object' && !Array.isArray(j['lessons-of-topic']))
      ? j['lessons-of-topic'] as Record<string, string[]>
      : {},
  }
}

export function loadTagsSync(): string[] {
  const filePath = resolveTagsFileSync()
  try {
    const raw = readFileSync(filePath, 'utf-8')
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const seen = new Set<string>()
    const result: string[] = []
    for (const item of parsed) {
      if (typeof item !== 'string' || !item.trim()) continue
      if (seen.has(item)) continue
      seen.add(item)
      result.push(item)
    }
    return result
  } catch {
    return []
  }
}

export async function listAvailableLessons(): Promise<string[]> {
  const slugs = await listLessonSlugs()
  return slugs.filter(slug => {
    try {
      const dir = resolveLessonDirSync(slug)
      return existsSync(path.join(dir, 'lesson.json')) && existsSync(path.join(dir, 'content.md'))
    } catch {
      return false
    }
  })
}
