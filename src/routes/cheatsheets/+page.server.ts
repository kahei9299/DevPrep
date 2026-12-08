import pythonMd from '$lib/cheatsheets/python.md?raw'
import cppMd from '$lib/cheatsheets/cpp.md?raw'
import javaMd from '$lib/cheatsheets/java.md?raw'
import type { PageServerLoad } from './$types'

const LANGUAGES = [
  { id: 'python', label: 'Python 3.11' },
  { id: 'cpp', label: 'C++17' },
  { id: 'java', label: 'Java 22' }
] as const

const SHEETS: Record<string, string> = {
  python: pythonMd,
  cpp: cppMd,
  java: javaMd
}

export const load: PageServerLoad = async ({ url }) => {
  const selected = url.searchParams.get('lang') ?? 'python'
  return {
    languages: LANGUAGES.map(l => ({ id: l.id, label: l.label })),
    sheets: SHEETS,
    selectedLang: LANGUAGES.some(l => l.id === selected) ? selected : 'python'
  }
}
