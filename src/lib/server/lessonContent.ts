import { readFileSync, existsSync, realpathSync } from 'node:fs'
import { resolveLessonDirSync, resolveLearnFileSync, resolveTagsFileSync, listLessonSlugs, getContentRoot, getBundledLessonsDir, getBundledLearnDir, isSafeSegment } from './contentPaths'
import path from 'node:path'

export type ContentMode = 'bundled-only' | 'effective'
export interface ContentContext { mode: ContentMode }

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

export interface TagsLoadResult { tags: string[]; errors: string[] }

// ── Helpers ─────────────────────────────────────────────────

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

function assertContained(resolved: string, containerDir: string): void {
  try {
    const real = realpathSync(resolved)
    const realContainer = realpathSync(containerDir)
    if (!real.startsWith(realContainer + path.sep) && real !== realContainer) {
      throw new Error(`Path escapes content root: ${resolved}`)
    }
  } catch (e) {
    if (e instanceof Error && e.message.startsWith('Path escapes')) throw e
    // File doesn't exist yet — realpathSync fails; that's fine, loadLessonSync checks existence
  }
}

// ── JSON Validation ─────────────────────────────────────────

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

  if (j.tags === undefined || j.tags === null) return { error: 'tags is required' }
  const tags = strArr(j.tags, 'tags'); if ('error' in tags) return tags
  if (j.references === undefined || j.references === null) return { error: 'references is required' }
  const references = strArr(j.references, 'references'); if ('error' in references) return references
  const relatedProblems = strArr(j.relatedProblems ?? [], 'relatedProblems'); if ('error' in relatedProblems) return relatedProblems
  const relatedLessons = strArr(j.relatedLessons ?? [], 'relatedLessons'); if ('error' in relatedLessons) return relatedLessons
  const exerciseSlugs = strArr(j.exerciseSlugs ?? [], 'exerciseSlugs'); if ('error' in exerciseSlugs) return exerciseSlugs

  if (j.sections === undefined || j.sections === null) return { error: 'sections is required' }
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

  if (j.questions === undefined || j.questions === null) return { error: 'questions is required' }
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

  if (j.activeRecall === undefined || j.activeRecall === null) return { error: 'activeRecall is required' }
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

// ── Lesson Loading ──────────────────────────────────────────

export function loadLessonSync(slug: string, context?: ContentContext): LessonData | { error: string } {
  if (!isSafeSegment(slug)) return { error: `Invalid lesson ID: ${slug}` }
  const dir = context?.mode === 'bundled-only'
    ? path.join(getBundledLessonsDir(), slug)
    : resolveLessonDirSync(slug)
  const bundledLessons = path.resolve('lessons')
  const userLessons = path.join(getContentRoot(), 'lessons')
  try {
    assertContained(dir, bundledLessons)
  } catch {
    try { assertContained(dir, userLessons) } catch { return { error: `Path escapes content root: ${dir}` } }
  }

  const jsonPath = path.join(dir, 'lesson.json')
  const mdPath = path.join(dir, 'content.md')

  // File-level containment
  try { assertContained(jsonPath, dir) } catch { return { error: `lesson.json path escapes lesson directory` } }
  try { assertContained(mdPath, dir) } catch { return { error: `content.md path escapes lesson directory` } }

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

// ── Path Loading ────────────────────────────────────────────

export function loadPathDefinitionSync(pathId: string, context?: ContentContext): PathDefinition | { error: string } {
  if (!isSafeSegment(pathId)) return { error: `Invalid path ID: ${pathId}` }
  const filePath = context?.mode === 'bundled-only'
    ? path.join(getBundledLearnDir(), pathId, 'pathinfo.json')
    : resolveLearnFileSync(pathId, 'pathinfo.json')
  // Containment check
  const bundledLearn = path.resolve('learn')
  const userLearn = path.join(getContentRoot(), 'learn')
  try { assertContained(filePath, bundledLearn) } catch {
    try { assertContained(filePath, userLearn) } catch { return { error: `Path escapes content root: ${filePath}` } }
  }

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

  const title = strNonEmpty(j.title, 'title'); if (typeof title === 'object') return title
  const description = str(j.description ?? '', 'description'); if (typeof description === 'object') return description

  if (!Array.isArray(j['topic-order'])) return { error: 'topic-order must be an array' }
  const topicOrder = j['topic-order'] as unknown[]
  for (let i = 0; i < topicOrder.length; i++) {
    if (typeof topicOrder[i] !== 'string') return { error: `topic-order[${i}] must be a string` }
  }

  if (!j['lessons-of-topic'] || typeof j['lessons-of-topic'] !== 'object' || Array.isArray(j['lessons-of-topic'])) {
    return { error: 'lessons-of-topic must be an object' }
  }
  const lot = j['lessons-of-topic'] as Record<string, unknown>
  const lessonsOfTopic: Record<string, string[]> = {}
  for (const [key, val] of Object.entries(lot)) {
    if (!Array.isArray(val)) return { error: `lessons-of-topic["${key}"] must be an array` }
    for (let i = 0; i < val.length; i++) {
      if (typeof val[i] !== 'string') return { error: `lessons-of-topic["${key}"][${i}] must be a string` }
    }
    lessonsOfTopic[key] = val as string[]
  }

  return {
    id: typeof j.id === 'string' ? j.id : pathId,
    title,
    description: typeof description === 'string' ? description : '',
    topicOrder: topicOrder as string[],
    lessonsOfTopic,
  }
}

// ── Tags ────────────────────────────────────────────────────

export function loadTagsSync(context?: ContentContext): string[] {
  return loadTagsWithDiagnostics(context).tags
}

export function loadTagsWithDiagnostics(context?: ContentContext): TagsLoadResult {
  const filePath = context?.mode === 'bundled-only'
    ? path.resolve('tags.json')
    : resolveTagsFileSync()
  // Containment check
  const bundledRoot = path.resolve('.')
  const userRoot = getContentRoot()
  try { assertContained(filePath, bundledRoot) } catch {
    try { assertContained(filePath, userRoot) } catch {
      return { tags: [], errors: [`tags.json path escapes content root: ${filePath}`] }
    }
  }
  let raw: string
  try {
    raw = readFileSync(filePath, 'utf-8')
  } catch {
    return { tags: [], errors: ['tags.json not found'] }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (e) {
    return { tags: [], errors: [`tags.json is not valid JSON: ${e instanceof Error ? e.message : e}`] }
  }

  if (!Array.isArray(parsed)) {
    return { tags: [], errors: ['tags.json must be a JSON array'] }
  }

  const errors: string[] = []
  const seen = new Set<string>()
  const tags: string[] = []
  for (let i = 0; i < parsed.length; i++) {
    const item = parsed[i]
    if (typeof item !== 'string') {
      errors.push(`tags.json[${i}] must be a string, got ${typeof item}`)
      continue
    }
    if (!item.trim()) {
      errors.push(`tags.json[${i}] is empty`)
      continue
    }
    if (seen.has(item)) {
      errors.push(`tags.json has duplicate tag: "${item}"`)
      continue
    }
    seen.add(item)
    tags.push(item)
  }

  return { tags, errors }
}

// ── Discovery ───────────────────────────────────────────────

export interface DiscoveryResult {
  available: string[]
  diagnostics: Array<{ slug: string; errors: string[] }>
  tagErrors: string[]
}

export async function listAvailableLessons(context?: ContentContext): Promise<DiscoveryResult> {
  const { validateLesson } = await import('./lessonValidation')
  const slugs = await listLessonSlugs()
  const tagsResult = loadTagsWithDiagnostics(context)
  const available: string[] = []
  const diagnostics: Array<{ slug: string; errors: string[] }> = []
  const tagConfigInvalid = tagsResult.errors.length > 0
  for (const slug of slugs) {
    try {
      const result = validateLesson(slug, { canonicalTags: tagsResult.tags, context })
      const allErrors = [...result.errors]
      if (tagConfigInvalid) {
        allErrors.push('Canonical tag configuration has errors — tag validation unreliable')
      }
      if (allErrors.length === 0) {
        available.push(slug)
      } else {
        diagnostics.push({ slug, errors: allErrors })
      }
    } catch (e) {
      diagnostics.push({ slug, errors: [`Validation crashed: ${e instanceof Error ? e.message : String(e)}`] })
    }
  }
  return { available, diagnostics, tagErrors: tagsResult.errors }
}
