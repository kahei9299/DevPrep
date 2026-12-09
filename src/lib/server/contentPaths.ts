import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, lstatSync, realpathSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * User-editable content lives in ~/cojudge (overridable via
 * COJUDGE_CONTENT_DIR / COJUDGE_HOME for tests and custom setups).
 *
 * Layout:
 *   <contentRoot>/problems/<slug>/metadata.json, statement.md, ...
 *   <contentRoot>/courses/<courseId>/courseinfo.json
 *
 * The repo-bundled `problems/` and `courses/` directories act as seed
 * content and as a read fallback. On first use the bundled content is
 * copied (missing files only, never overwriting user edits) into the
 * user folder so users can view / edit / add problems, test cases,
 * solutions and courses by managing their own ~/cojudge folder.
 */

export function getContentRoot(): string {
	const override =
		process.env.COJUDGE_CONTENT_DIR?.trim() || process.env.COJUDGE_HOME?.trim();
	if (override) return path.resolve(override);
	return path.join(os.homedir(), 'cojudge');
}

export function getProblemsDir(): string {
	return path.join(getContentRoot(), 'problems');
}

export function getCoursesDir(): string {
	return path.join(getContentRoot(), 'courses');
}

export function getBundledProblemsDir(): string {
	return path.resolve('problems');
}

export function getBundledCoursesDir(): string {
	return path.resolve('courses');
}

export function isSafeSegment(segment: string): boolean {
	return (
		!!segment &&
		segment !== '.' &&
		segment !== '..' &&
		!segment.includes('/') &&
		!segment.includes('\\') &&
		!segment.includes('\0')
	);
}

/** Prefer the user copy; fall back to the bundled copy. */
export function resolveProblemDirSync(slug: string): string {
	if (!isSafeSegment(slug)) throw new Error(`Invalid problem ID: ${slug}`);
	const userDir = path.join(getProblemsDir(), slug);
	try {
		if (existsSync(userDir)) return userDir;
	} catch {
		// ignore and fall back
	}
	return path.join(getBundledProblemsDir(), slug);
}

/** Prefer the user copy; fall back to the bundled copy. */
export async function resolveProblemDir(slug: string): Promise<string> {
	if (!isSafeSegment(slug)) throw new Error(`Invalid problem ID: ${slug}`);
	const userDir = path.join(getProblemsDir(), slug);
	try {
		await fs.access(userDir);
		return userDir;
	} catch {
		return path.join(getBundledProblemsDir(), slug);
	}
}

/**
 * Resolve a file inside a problem dir, preferring ~/cojudge and falling
 * back to the bundled repo copy. Returns the first path that exists, or
 * the user path (for a useful error message) when neither exists.
 */
export function resolveProblemFileSync(slug: string, ...rest: string[]): string {
	if (!isSafeSegment(slug)) throw new Error(`Invalid problem ID: ${slug}`);
	for (const segment of rest) {
		if (!isSafeSegment(segment)) throw new Error(`Invalid path segment: ${segment}`);
	}
	const userPath = path.join(getProblemsDir(), slug, ...rest);
	try {
		if (existsSync(userPath)) return userPath;
	} catch {
		// ignore
	}
	const bundledPath = path.join(getBundledProblemsDir(), slug, ...rest);
	try {
		if (existsSync(bundledPath)) return bundledPath;
	} catch {
		// ignore
	}
	return userPath;
}

export async function resolveProblemFile(slug: string, ...rest: string[]): Promise<string> {
	if (!isSafeSegment(slug)) throw new Error(`Invalid problem ID: ${slug}`);
	for (const segment of rest) {
		if (!isSafeSegment(segment)) throw new Error(`Invalid path segment: ${segment}`);
	}
	const userPath = path.join(getProblemsDir(), slug, ...rest);
	try {
		await fs.access(userPath);
		return userPath;
	} catch {
		// fall through to bundled
	}
	const bundledPath = path.join(getBundledProblemsDir(), slug, ...rest);
	try {
		await fs.access(bundledPath);
		return bundledPath;
	} catch {
		return userPath;
	}
}

/** Read a problem file from ~/cojudge first, then the bundled copy. */
export async function readProblemFile(slug: string, file: string): Promise<string> {
	const filePath = await resolveProblemFile(slug, file);
	return fs.readFile(filePath, 'utf-8');
}

export function resolveCourseFileSync(courseId: string, ...rest: string[]): string {
	const userPath = path.join(getCoursesDir(), courseId, ...rest);
	try {
		if (existsSync(userPath)) return userPath;
	} catch {
		// ignore
	}
	const bundledPath = path.join(getBundledCoursesDir(), courseId, ...rest);
	try {
		if (existsSync(bundledPath)) return bundledPath;
	} catch {
		// ignore
	}
	return userPath;
}

/**
 * Where a problem/course comes from:
 * - `custom` — only exists in ~/cojudge (user-created)
 * - `modified` — exists in ~/cojudge and differs from the bundled copy (user-edited)
 * - `bundled` — identical to (or only in) the bundled copy
 */
export type ContentSource = 'custom' | 'modified' | 'bundled';

const PROBLEM_COMPARE_FILES = [
	'metadata.json',
	'statement.md',
	'official-tests.json',
	'Marker.java',
	'solution.md'
];

const COURSE_COMPARE_FILES = ['courseinfo.json'];

async function readIfExists(filePath: string): Promise<string | null> {
	try {
		return await fs.readFile(filePath, 'utf-8');
	} catch {
		return null;
	}
}

/** Compare a user dir against its bundled counterpart (missing files only, never writes). */
async function compareDirToBundled(
	userDir: string,
	bundledDir: string,
	files: string[]
): Promise<ContentSource> {
	let bundledExists = false;
	try {
		await fs.access(bundledDir);
		bundledExists = true;
	} catch {
		bundledExists = false;
	}
	let userExists = false;
	try {
		await fs.access(userDir);
		userExists = true;
	} catch {
		userExists = false;
	}
	if (!bundledExists) return userExists ? 'custom' : 'bundled';
	if (!userExists) return 'bundled';

	const comparisons = await Promise.all(
		files.map(async (file) => {
			const [userContent, bundledContent] = await Promise.all([
				readIfExists(path.join(userDir, file)),
				readIfExists(path.join(bundledDir, file))
			]);
			return userContent === bundledContent;
		})
	);
	return comparisons.every(Boolean) ? 'bundled' : 'modified';
}

export function getProblemSource(slug: string): Promise<ContentSource> {
	return compareDirToBundled(
		path.join(getProblemsDir(), slug),
		path.join(getBundledProblemsDir(), slug),
		PROBLEM_COMPARE_FILES
	);
}

export function getCourseSource(courseId: string): Promise<ContentSource> {
	return compareDirToBundled(
		path.join(getCoursesDir(), courseId),
		path.join(getBundledCoursesDir(), courseId),
		COURSE_COMPARE_FILES
	);
}

export async function getProblemSources(slugs: string[]): Promise<Record<string, ContentSource>> {
	const entries = await Promise.all(slugs.map(async (slug) => [slug, await getProblemSource(slug)] as const));
	return Object.fromEntries(entries);
}

export async function getCourseSources(ids: string[]): Promise<Record<string, ContentSource>> {
	const entries = await Promise.all(ids.map(async (id) => [id, await getCourseSource(id)] as const));
	return Object.fromEntries(entries);
}

/** Union of problem slugs from ~/cojudge and the bundled copy (user wins). */
export async function listProblemSlugs(): Promise<string[]> {
	const seen = new Set<string>();
	for (const dir of [getProblemsDir(), getBundledProblemsDir()]) {
		try {
			const entries = await fs.readdir(dir, { withFileTypes: true });
			for (const entry of entries) {
				if (entry.isDirectory()) seen.add(entry.name);
			}
		} catch {
			// missing dir is fine
		}
	}
	return [...seen].sort();
}

/** Union of course ids from ~/cojudge and the bundled copy. */
export async function listCourseIds(): Promise<string[]> {
	const seen = new Set<string>();
	for (const dir of [getCoursesDir(), getBundledCoursesDir()]) {
		try {
			const entries = await fs.readdir(dir, { withFileTypes: true });
			for (const entry of entries) {
				if (entry.isDirectory()) seen.add(entry.name);
			}
		} catch {
			// missing dir is fine
		}
	}
	return [...seen].sort();
}

// ── Lessons ──────────────────────────────────────────────────

export function getLessonsDir(): string {
	return path.join(getContentRoot(), 'lessons');
}

export function getBundledLessonsDir(): string {
	return path.resolve('lessons');
}

export function resolveLessonDirSync(slug: string): string {
	if (!isSafeSegment(slug)) throw new Error(`Invalid lesson ID: ${slug}`);
	const userDir = path.join(getLessonsDir(), slug);
	try {
		if (existsSync(userDir)) return userDir;
	} catch {
		// ignore
	}
	return path.join(getBundledLessonsDir(), slug);
}

export function resolveLessonFileSync(slug: string, ...rest: string[]): string {
	if (!isSafeSegment(slug)) throw new Error(`Invalid lesson ID: ${slug}`);
	for (const segment of rest) {
		if (!isSafeSegment(segment)) throw new Error(`Invalid path segment: ${segment}`);
	}
	// Resolve through resolveLessonDirSync to ensure both files come from the same directory
	const dir = resolveLessonDirSync(slug);
	return path.join(dir, ...rest);
}

export async function listLessonSlugs(): Promise<string[]> {
	const seen = new Set<string>();
	for (const dir of [getLessonsDir(), getBundledLessonsDir()]) {
		try {
			const entries = await fs.readdir(dir, { withFileTypes: true });
			for (const entry of entries) {
				if (entry.isDirectory()) seen.add(entry.name);
			}
		} catch {
			// missing dir is fine
		}
	}
	return [...seen].sort();
}

// ── Learning Paths ───────────────────────────────────────────

export function getLearnDir(): string {
	return path.join(getContentRoot(), 'learn');
}

export function getBundledLearnDir(): string {
	return path.resolve('learn');
}

export function resolveLearnFileSync(pathId: string, ...rest: string[]): string {
	if (!isSafeSegment(pathId)) throw new Error(`Invalid path ID: ${pathId}`);
	for (const segment of rest) {
		if (!isSafeSegment(segment)) throw new Error(`Invalid path segment: ${segment}`);
	}
	const userPath = path.join(getLearnDir(), pathId, ...rest);
	try {
		if (existsSync(userPath)) return userPath;
	} catch {
		// ignore
	}
	const bundledPath = path.join(getBundledLearnDir(), pathId, ...rest);
	try {
		if (existsSync(bundledPath)) return bundledPath;
	} catch {
		// ignore
	}
	return userPath;
}

export async function listPathIds(): Promise<string[]> {
	const seen = new Set<string>();
	for (const dir of [getLearnDir(), getBundledLearnDir()]) {
		try {
			const entries = await fs.readdir(dir, { withFileTypes: true });
			for (const entry of entries) {
				if (entry.isDirectory()) seen.add(entry.name);
			}
		} catch {
			// missing dir is fine
		}
	}
	return [...seen].sort();
}

// ── Tags ─────────────────────────────────────────────────────

export function resolveTagsFileSync(): string {
	const userPath = path.join(getContentRoot(), 'tags.json');
	try {
		if (existsSync(userPath)) return userPath;
	} catch {
		// ignore
	}
	return path.resolve('tags.json');
}

const USER_README = `# Cojudge content

This folder is yours. Cojudge reads problems and courses from here first.

- \`problems/<slug>/\` — statement.md, metadata.json, official-tests.json, Marker.java, solution.md (optional), images
- \`courses/<course-id>/courseinfo.json\` — category order + problem lists

You can view, edit, add or delete anything here — changes take effect
immediately (no restart needed, just refresh the browser or re-run the CLI).

After you add a problem, verify it with the Cojudge CLI (Docker required):

\`\`\`bash
cojudge run <slug> Solution.py
cojudge submit <slug> Solution.py
\`\`\`

Missing files are seeded from the bundled Cojudge content on startup and
pristine (unedited) copies are auto-updated when a new Cojudge version
ships fixes — your edits are never overwritten. If a problem shows as
"Modified" but you never edited it, reset it in Manage Problems (or delete
its folder to re-seed). Set COJUDGE_CONTENT_DIR
to use a different folder.
`;

function hashBuffer(buf: Buffer): string {
	return createHash('sha256').update(buf).digest('hex');
}

async function hashFileOrNull(filePath: string): Promise<string | null> {
	try {
		return hashBuffer(await fs.readFile(filePath));
	} catch {
		return null;
	}
}

const SEED_STATE_FILENAME = '.cojudge-seed.json';
const SEED_STATE_VERSION = 1;

function getSeedStatePath(): string {
	return path.join(getContentRoot(), SEED_STATE_FILENAME);
}

async function readSeedManifest(): Promise<{ files: Record<string, string> }> {
	try {
		const raw = await fs.readFile(getSeedStatePath(), 'utf-8');
		const parsed = JSON.parse(raw) as { files?: unknown };
		if (parsed && typeof parsed === 'object' && parsed.files && typeof parsed.files === 'object') {
			const files: Record<string, string> = {};
			for (const [key, value] of Object.entries(parsed.files as Record<string, unknown>)) {
				if (
					typeof key === 'string' &&
					typeof value === 'string' &&
					/^[0-9a-f]{64}$/.test(value) &&
					(key.startsWith('problems/') || key.startsWith('courses/') || key.startsWith('lessons/') || key.startsWith('learn/') || key === 'tags.json') &&
					!key.includes('..') &&
					!key.includes('\\')
				) {
					files[key] = value;
				}
			}
			return { files };
		}
	} catch {
		// Missing or corrupt manifest — treated as "no baseline" (see sync below).
	}
	return { files: {} };
}

async function writeSeedManifest(files: Record<string, string>): Promise<void> {
	await fs.writeFile(
		getSeedStatePath(),
		JSON.stringify({ version: SEED_STATE_VERSION, files }, null, 2),
		'utf-8'
	);
}

async function collectFilesRecursive(
	baseDir: string,
	prefix: string,
	out: Map<string, { abs: string; hash: string }>
): Promise<void> {
	let entries;
	try {
		entries = await fs.readdir(baseDir, { withFileTypes: true });
	} catch {
		return;
	}
	for (const entry of entries) {
		// Skip OS noise.
		if (entry.name === '.DS_Store') continue;
		const abs = path.join(baseDir, entry.name);
		const rel = `${prefix}/${entry.name}`;
		if (entry.isDirectory()) {
			await collectFilesRecursive(abs, rel, out);
		} else if (entry.isFile()) {
			const hash = await hashFileOrNull(abs);
			if (hash !== null) out.set(rel, { abs, hash });
		}
	}
}

/** All bundled files under problems/, courses/, lessons/, learn/, and tags.json. */
async function collectBundledFiles(): Promise<Map<string, { abs: string; hash: string }>> {
	const out = new Map<string, { abs: string; hash: string }>();
	await collectFilesRecursive(getBundledProblemsDir(), 'problems', out);
	await collectFilesRecursive(getBundledCoursesDir(), 'courses', out);
	await collectFilesRecursive(getBundledLessonsDir(), 'lessons', out);
	await collectFilesRecursive(getBundledLearnDir(), 'learn', out);
	const bundledTags = path.resolve('tags.json');
	const tagsHash = await hashFileOrNull(bundledTags);
	if (tagsHash !== null) out.set('tags.json', { abs: bundledTags, hash: tagsHash });
	return out;
}

async function pruneEmptyParents(startPath: string, root: string): Promise<void> {
	const stop = path.resolve(root);
	const protectedDirs = new Set([
		path.join(stop, 'problems'),
		path.join(stop, 'courses'),
		path.join(stop, 'lessons'),
		path.join(stop, 'learn'),
	]);
	let dir = path.dirname(startPath);
	while (dir.startsWith(stop) && path.resolve(dir) !== stop) {
		if (protectedDirs.has(path.resolve(dir))) break;
		try {
			const entries = await fs.readdir(dir);
			if (entries.length > 0) break;
			await fs.rmdir(dir);
		} catch {
			break;
		}
		const parent = path.dirname(dir);
		if (parent === dir) break;
		dir = parent;
	}
}

type LessonSyncState = 'pristine' | 'modified' | 'partial' | 'new'

export async function computeLessonSyncStates(
	bundled: Map<string, { abs: string; hash: string }>,
	prevFiles: Record<string, string>,
	root: string
): Promise<Map<string, LessonSyncState>> {
	const states = new Map<string, LessonSyncState>()
	const slugs = new Set<string>()
	for (const rel of [...bundled.keys(), ...Object.keys(prevFiles)]) {
		const match = rel.match(/^lessons\/([^/]+)\/(lesson\.json|content\.md)$/)
		if (match) slugs.add(match[1])
	}

	for (const slug of slugs) {
		const jsonRel = `lessons/${slug}/lesson.json`
		const mdRel = `lessons/${slug}/content.md`
		const jsonUser = path.join(root, 'lessons', slug, 'lesson.json')
		const mdUser = path.join(root, 'lessons', slug, 'content.md')

		const dirExists = existsSync(path.join(root, 'lessons', slug))
		const jsonExists = existsSync(jsonUser)
		const mdExists = existsSync(mdUser)

		// Empty existing directory → treat as incomplete override
		if (dirExists && !jsonExists && !mdExists) {
			states.set(slug, 'partial')
			continue
		}

		if (!jsonExists && !mdExists) {
			states.set(slug, 'new')
			continue
		}

		const jsonPrev = prevFiles[jsonRel]
		const mdPrev = prevFiles[mdRel]

		const jsonModified = jsonExists && (
			jsonPrev === undefined || (await hashFileOrNull(jsonUser)) !== jsonPrev
		)
		const mdModified = mdExists && (
			mdPrev === undefined || (await hashFileOrNull(mdUser)) !== mdPrev
		)

		if (jsonModified || mdModified) {
			states.set(slug, 'modified')
		} else if (jsonExists !== mdExists) {
			states.set(slug, 'partial')
		} else {
			states.set(slug, 'pristine')
		}
	}
	return states
}

// ── Sync Roots ──────────────────────────────────────────────

export interface SyncRoots {
	userRoot: string
	bundledProblems: string
	bundledCourses: string
	bundledLessons: string
	bundledLearn: string
	bundledTags: string
}

/** @deprecated Use SyncRoots */
export type __SyncRoots = SyncRoots

export interface SyncResult {
	diagnostics: string[]
}

function isContainedIn(target: string, container: string): boolean {
	const resolved = path.resolve(target)
	const containerResolved = path.resolve(container)
	if (resolved !== containerResolved && !resolved.startsWith(containerResolved + path.sep)) return false
	// Walk existing ancestors for escaping symlinks
	let current = resolved
	while (current !== containerResolved && current !== path.dirname(current)) {
		try {
			const stat = lstatSync(current)
			if (stat.isSymbolicLink()) {
				const real = realpathSync(current)
				if (real !== containerResolved && !real.startsWith(containerResolved + path.sep)) return false
			}
		} catch {
			// doesn't exist yet — continue checking ancestors
		}
		current = path.dirname(current)
	}
	return true
}

async function readManifestFrom(manifestPath: string): Promise<{ files: Record<string, string> }> {
	try {
		const raw = await fs.readFile(manifestPath, 'utf-8')
		const parsed = JSON.parse(raw) as { files?: unknown }
		if (parsed && typeof parsed === 'object' && parsed.files && typeof parsed.files === 'object') {
			const files: Record<string, string> = {}
			for (const [key, value] of Object.entries(parsed.files as Record<string, unknown>)) {
				if (
					typeof key === 'string' &&
					typeof value === 'string' &&
					/^[0-9a-f]{64}$/.test(value) &&
					(key.startsWith('problems/') || key.startsWith('courses/') || key.startsWith('lessons/') || key.startsWith('learn/') || key === 'tags.json') &&
					!key.includes('..') &&
					!key.includes('\\')
				) {
					files[key] = value
				}
			}
			return { files }
		}
	} catch {
		// Missing or corrupt manifest
	}
	return { files: {} }
}

async function writeManifestTo(manifestPath: string, files: Record<string, string>): Promise<void> {
	await fs.writeFile(
		manifestPath,
		JSON.stringify({ version: SEED_STATE_VERSION, files }, null, 2),
		'utf-8'
	)
}

async function collectBundledFilesFrom(roots: SyncRoots): Promise<Map<string, { abs: string; hash: string }>> {
	const out = new Map<string, { abs: string; hash: string }>()
	await collectFilesRecursive(roots.bundledProblems, 'problems', out)
	await collectFilesRecursive(roots.bundledCourses, 'courses', out)
	await collectFilesRecursive(roots.bundledLessons, 'lessons', out)
	await collectFilesRecursive(roots.bundledLearn, 'learn', out)
	const tagsHash = await hashFileOrNull(roots.bundledTags)
	if (tagsHash !== null) out.set('tags.json', { abs: roots.bundledTags, hash: tagsHash })
	return out
}

/** Core sync implementation. Accepts configurable roots for testability. */
export async function syncContentRoots(roots: SyncRoots): Promise<SyncResult> {
	const manifestPath = path.join(roots.userRoot, SEED_STATE_FILENAME)
	const diagnostics: string[] = []

	await fs.mkdir(path.join(roots.userRoot, 'problems'), { recursive: true })
	await fs.mkdir(path.join(roots.userRoot, 'courses'), { recursive: true })
	await fs.mkdir(path.join(roots.userRoot, 'lessons'), { recursive: true })
	await fs.mkdir(path.join(roots.userRoot, 'learn'), { recursive: true })

	const prev = await readManifestFrom(manifestPath)
	const bundled = await collectBundledFilesFrom(roots)
	const lessonStates = await computeLessonSyncStates(bundled, prev.files, roots.userRoot)

	// Report skipped lessons
	for (const [slug, state] of lessonStates) {
		if (state === 'modified') {
			diagnostics.push(`Lesson "${slug}" has user modifications — upstream update skipped`)
		} else if (state === 'partial') {
			diagnostics.push(`Lesson "${slug}" has incomplete override — skipped`)
		}
	}

	const next: Record<string, string> = {}
	for (const [rel, { abs, hash: bundledHash }] of bundled) {
		const lessonSlug = getLessonSlugFromRel(rel)
		if (lessonSlug) {
			const state = lessonStates.get(lessonSlug)
			if (state === 'modified' || state === 'partial') {
				if (prev.files[rel] !== undefined) next[rel] = prev.files[rel]
				continue
			}
		}
		next[rel] = bundledHash
		const userPath = path.join(roots.userRoot, ...rel.split('/'))
		if (!isContainedIn(userPath, roots.userRoot)) {
			diagnostics.push(`Skipped ${rel}: path escapes content root`)
			continue
		}
		let userExists = false
		try { await fs.access(userPath); userExists = true } catch { userExists = false }
		if (!userExists) {
			await fs.mkdir(path.dirname(userPath), { recursive: true })
			await fs.copyFile(abs, userPath)
			continue
		}
		const prevHash = prev.files[rel]
		if (prevHash === undefined) continue
		if (prevHash === bundledHash) continue
		const userHash = await hashFileOrNull(userPath)
		if (userHash === null) {
			await fs.mkdir(path.dirname(userPath), { recursive: true })
			await fs.copyFile(abs, userPath)
		} else if (userHash === prevHash) {
			await fs.copyFile(abs, userPath)
		}
	}

	for (const rel of Object.keys(prev.files)) {
		if (bundled.has(rel)) continue
		if (!rel.startsWith('problems/') && !rel.startsWith('courses/') && !rel.startsWith('lessons/') && !rel.startsWith('learn/') && rel !== 'tags.json') continue
		const userPath = path.join(roots.userRoot, ...rel.split('/'))
		if (!isContainedIn(userPath, roots.userRoot)) {
			diagnostics.push(`Skipped removal ${rel}: path escapes content root`)
			continue
		}
		const userHash = await hashFileOrNull(userPath)
		if (userHash === null) continue
		if (userHash === prev.files[rel]) {
			const lessonSlug = getLessonSlugFromRel(rel)
			if (lessonSlug) {
				const state = lessonStates.get(lessonSlug)
				if (state === 'modified' || state === 'partial') {
					next[rel] = prev.files[rel]
					continue
				}
			}
			try { await fs.rm(userPath, { force: true }) } catch { /* ignore */ }
			await pruneEmptyParents(userPath, roots.userRoot)
		}
	}

	await writeManifestTo(manifestPath, next)
	return { diagnostics }
}

function getLessonSlugFromRel(rel: string): string | null {
	const m = rel.match(/^lessons\/([^/]+)\//)
	return m ? m[1] : null
}

/**
 * Smart sync: seed missing files AND auto-update pristine (unedited) copies
 * when the bundled content changed, without ever overwriting user edits.
 *
 * A `.cojudge-seed.json` manifest in the content root remembers the hash of
 * every bundled file at the last sync:
 * - user file missing → copy from bundled (first seed, new problems, re-seed).
 * - bundled hash unchanged since last sync → keep user file (preserves edits).
 * - bundled changed + user file still matches the last-seeded hash (pristine)
 *   → overwrite with the new bundled file (user receives maintainer fixes).
 * - bundled changed + user file differs from last-seeded (user-edited or
 *   pre-manifest stale copy) → preserve the user file (never overwrite edits).
 * - bundled file removed + user copy pristine → remove the user copy.
 *
 * Installs that predate the manifest have no baseline: differing files are
 * preserved (safe — never overwrite a possible user edit) and recorded
 * against the current bundled hashes. Those show as `modified` until the
 * user resets them once via Manage Problems; afterwards auto-updates work.
 */
/** @deprecated Use syncContentRoots */
export const __syncWithRootsForTest = syncContentRoots

async function syncUserContent(): Promise<void> {
	const roots: SyncRoots = {
		userRoot: getContentRoot(),
		bundledProblems: getBundledProblemsDir(),
		bundledCourses: getBundledCoursesDir(),
		bundledLessons: getBundledLessonsDir(),
		bundledLearn: getBundledLearnDir(),
		bundledTags: path.resolve('tags.json'),
	}
	const { diagnostics } = await syncContentRoots(roots)
	for (const msg of diagnostics) console.info(`[content-sync] ${msg}`)
	const readmePath = path.join(roots.userRoot, 'README.md')
	try { await fs.access(readmePath) } catch { await fs.writeFile(readmePath, USER_README, 'utf-8') }
}

/** Copy missing lesson directories as a whole unit — don't copy individual files into existing dirs */
async function copyMissingLessonDirs(src: string, dest: string): Promise<void> {
	let entries;
	try {
		entries = await fs.readdir(src, { withFileTypes: true });
	} catch {
		return;
	}
	await fs.mkdir(dest, { recursive: true });
	for (const entry of entries) {
		if (entry.name === '.DS_Store') continue;
		if (!entry.isDirectory()) continue;
		const srcDir = path.join(src, entry.name);
		const destDir = path.join(dest, entry.name);
		let destExists = false;
		try { await fs.access(destDir); destExists = true } catch { destExists = false }
		// Only copy the whole lesson dir if it doesn't exist at all — never mix
		if (!destExists) {
			await fs.cp(srcDir, destDir, { recursive: true });
		}
	}
}

async function copyMissingRecursive(src: string, dest: string): Promise<void> {
	let entries;
	try {
		entries = await fs.readdir(src, { withFileTypes: true });
	} catch {
		return;
	}
	await fs.mkdir(dest, { recursive: true });
	for (const entry of entries) {
		// Skip OS noise.
		if (entry.name === '.DS_Store') continue;
		const srcPath = path.join(src, entry.name);
		const destPath = path.join(dest, entry.name);
		let destExists = false;
		try {
			await fs.access(destPath);
			destExists = true;
		} catch {
			destExists = false;
		}
		if (entry.isDirectory()) {
			if (!destExists) {
				await fs.cp(srcPath, destPath, { recursive: true });
			} else {
				await copyMissingRecursive(srcPath, destPath);
			}
		} else if (entry.isFile()) {
			if (!destExists) {
				await fs.copyFile(srcPath, destPath);
			}
		}
	}
}

let ensurePromise: Promise<void> | null = null;

/**
 * Seed ~/cojudge/problems and ~/cojudge/courses from the bundled content.
 * Missing files are copied, pristine (unedited) copies are auto-updated to
 * new bundled versions, and user edits are never overwritten.
 * Safe to call on every startup / request; cheap after the first seed.
 */
export function ensureUserContentSeeded(): Promise<void> {
	if (!ensurePromise) {
		ensurePromise = (async () => {
			try {
				await syncUserContent();
			} catch {
				// Seeding must never break serving — fall back to legacy
				// copy-missing so new problems still appear, readers fall
				// back to bundled content.
				try {
					const root = getContentRoot();
					await fs.mkdir(path.join(root, 'problems'), { recursive: true });
					await fs.mkdir(path.join(root, 'courses'), { recursive: true });
					await fs.mkdir(path.join(root, 'lessons'), { recursive: true });
					await fs.mkdir(path.join(root, 'learn'), { recursive: true });
					await copyMissingRecursive(getBundledProblemsDir(), getProblemsDir());
					await copyMissingRecursive(getBundledCoursesDir(), getCoursesDir());
					await copyMissingLessonDirs(getBundledLessonsDir(), getLessonsDir());
					await copyMissingRecursive(getBundledLearnDir(), getLearnDir());
					const readmePath = path.join(root, 'README.md');
					try {
						await fs.access(readmePath);
					} catch {
						await fs.writeFile(readmePath, USER_README, 'utf-8');
					}
				} catch {
					// ignore — readers fall back to bundled content.
				}
			}
		})().finally(() => {
			// Allow a retry on the next call if this attempt ran while the
			// bundled dirs were temporarily unavailable.
		});
	}
	return ensurePromise;
}

/** Reset the seeding memo (tests only). */
export function __resetEnsureMemoForTests(): void {
	ensurePromise = null;
}

function assertSafeContentId(id: string): void {
	if (!isSafeSegment(id)) throw new Error(`Invalid id: ${id}`);
}

async function refreshManifestPrefix(prefix: string): Promise<void> {
	const [prev, bundled] = await Promise.all([readSeedManifest(), collectBundledFiles()]);
	const next = { ...prev.files };
	for (const key of Object.keys(next)) {
		if (key === prefix.slice(0, -1) || key.startsWith(prefix)) delete next[key];
	}
	for (const [rel, { hash }] of bundled) {
		if (rel.startsWith(prefix)) next[rel] = hash;
	}
	await writeSeedManifest(next);
}

/**
 * Reset a problem to its bundled copy, discarding ~/cojudge edits.
 * Used to recover stale pre-manifest copies and to accept upstream fixes
 * over local edits. Throws when there is no bundled problem to reset to.
 */
export async function resetProblemToBundled(slug: string): Promise<void> {
	assertSafeContentId(slug);
	await ensureUserContentSeeded();
	const bundledDir = path.join(getBundledProblemsDir(), slug);
	try {
		const stat = await fs.stat(bundledDir);
		if (!stat.isDirectory()) throw new Error('not-a-dir');
	} catch {
		throw new Error(`No bundled problem '${slug}' to reset to`);
	}
	const userDir = path.join(getProblemsDir(), slug);
	await fs.rm(userDir, { recursive: true, force: true });
	await fs.cp(bundledDir, userDir, { recursive: true });
	await refreshManifestPrefix(`problems/${slug}/`);
}

/** Reset a course to its bundled copy, discarding ~/cojudge edits. */
export async function resetCourseToBundled(courseId: string): Promise<void> {
	assertSafeContentId(courseId);
	await ensureUserContentSeeded();
	const bundledDir = path.join(getBundledCoursesDir(), courseId);
	try {
		const stat = await fs.stat(bundledDir);
		if (!stat.isDirectory()) throw new Error('not-a-dir');
	} catch {
		throw new Error(`No bundled course '${courseId}' to reset to`);
	}
	const userDir = path.join(getCoursesDir(), courseId);
	await fs.rm(userDir, { recursive: true, force: true });
	await fs.cp(bundledDir, userDir, { recursive: true });
	await refreshManifestPrefix(`courses/${courseId}/`);
}

/** Reset every `modified` problem/course to its bundled copy. */
export async function resetAllModifiedToBundled(): Promise<void> {
	await ensureUserContentSeeded();
	const [slugs, ids] = await Promise.all([listProblemSlugs(), listCourseIds()]);
	const [problemSources, courseSources] = await Promise.all([
		getProblemSources(slugs),
		getCourseSources(ids)
	]);
	for (const slug of slugs) {
		if (problemSources[slug] !== 'modified') continue;
		try {
			await resetProblemToBundled(slug);
		} catch {
			// Custom content has no bundled copy — nothing to reset to.
		}
	}
	for (const id of ids) {
		if (courseSources[id] !== 'modified') continue;
		try {
			await resetCourseToBundled(id);
		} catch {
			// ignore
		}
	}
}
