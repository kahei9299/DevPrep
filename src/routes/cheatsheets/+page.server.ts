import fs from 'node:fs'
import path from 'node:path'
import type { PageServerLoad } from './$types'

const CHEATSHEET_DIR = path.resolve('src/lib/cheatsheets')

const LANGUAGES = [
  { id: 'python', label: 'Python 3.11', file: 'python.md' },
  { id: 'cpp', label: 'C++17', file: 'cpp.md' },
  { id: 'java', label: 'Java 22', file: 'java.md' }
] as const

export const load: PageServerLoad = async ({ url }) => {
  const selected = url.searchParams.get('lang') ?? 'python'
  const sheets: Record<string, string> = {}
  for (const lang of LANGUAGES) {
    try {
      sheets[lang.id] = fs.readFileSync(path.join(CHEATSHEET_DIR, lang.file), 'utf-8')
    } catch {
      sheets[lang.id] = `# ${lang.label} Cheatsheet\n\nContent not available.`
    }
  }
  return {
    languages: LANGUAGES.map(l => ({ id: l.id, label: l.label })),
    sheets,
    selectedLang: LANGUAGES.some(l => l.id === selected) ? selected : 'python'
  }
}
