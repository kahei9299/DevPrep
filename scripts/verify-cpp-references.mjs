#!/usr/bin/env node
/**
 * Verify C++20 reference solution coverage, structure, and signatures.
 * Produces a JSON manifest at docs/cpp-reference-manifest.json.
 *
 * Usage: node scripts/verify-cpp-references.mjs
 */

import fs from 'node:fs';
import path from 'node:path';

const courseInfo = JSON.parse(fs.readFileSync('courses/nc250/courseinfo.json', 'utf-8'));
const slugs = [];
for (const cat of courseInfo['category-order']) {
  for (const p of courseInfo['problems-of-category'][cat] ?? []) {
    if (!slugs.includes(p)) slugs.push(p);
  }
}
for (const [, probs] of Object.entries(courseInfo['problems-of-category'])) {
  for (const p of probs) {
    if (!slugs.includes(p)) slugs.push(p);
  }
}

function extractCppBlock(md) {
  const m = md.match(/```cpp\n([\s\S]*?)\n```/);
  return m ? m[1] : null;
}

function checkSignature(slug, code) {
  const metaPath = path.join('problems', slug, 'metadata.json');
  if (!fs.existsSync(metaPath)) return { ok: false, issue: 'metadata.json not found' };
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
  const starter = (meta.starterCode?.cpp ?? '');
  // Strip comment blocks (struct definitions like ListNode, TreeNode)
  const noComments = starter.replace(/\/\*[\s\S]*?\*\//g, '');
  const classMatch = noComments.match(/class\s+(\w+)/);
  if (!classMatch) return { ok: true, issue: null }; // no class in starter
  const cls = classMatch[1];
  if (!code.includes(`class ${cls}`)) {
    return { ok: false, issue: `Expected class ${cls}` };
  }
  // Extract method names (skip struct fields)
  const skip = new Set(['val', 'next', 'left', 'right']);
  const methods = [];
  for (const m of noComments.matchAll(/(?:vector|int|bool|string|double|void|TreeNode|ListNode|Node)\S*\s+(\w+)\s*\(/g)) {
    if (!skip.has(m[1])) methods.push(m[1]);
  }
  const missing = methods.filter(m => !code.includes(m + '('));
  if (missing.length > 0) {
    return { ok: false, issue: `Missing methods: ${missing.join(', ')}` };
  }
  return { ok: true, issue: null };
}

const manifest = [];
let added = 0, structureChecked = 0, sigChecked = 0, issues = 0;

for (const slug of slugs) {
  const refPath = path.join('problems', slug, 'solution.cpp.md');
  const entry = {
    slug, path: refPath,
    status: 'missing',
    hasCode: false, hasHeadings: false, signatureOk: false,
    compiled: null, runtimeTested: null,
    issue: null
  };

  if (!fs.existsSync(refPath)) {
    entry.issue = 'File not found';
    issues++;
    manifest.push(entry);
    continue;
  }

  added++;
  entry.status = 'added';
  const content = fs.readFileSync(refPath, 'utf-8');
  const code = extractCppBlock(content);

  if (code) {
    entry.hasCode = true;
  } else {
    entry.issue = 'No ```cpp code fence';
    issues++;
    manifest.push(entry);
    continue;
  }

  const hasApproach = /^## Approach/m.test(content);
  const hasComplexity = /^## Complexity/m.test(content);
  const hasImpl = /^## C\+\+20 Implementation/m.test(content);
  if (hasApproach && hasComplexity && hasImpl) {
    entry.hasHeadings = true;
  } else {
    const missing = [];
    if (!hasApproach) missing.push('Approach');
    if (!hasComplexity) missing.push('Complexity');
    if (!hasImpl) missing.push('C++20 Implementation');
    entry.issue = `Missing headings: ${missing.join(', ')}`;
    issues++;
    manifest.push(entry);
    continue;
  }

  if (entry.hasCode && entry.hasHeadings) {
    entry.status = 'structure_checked';
    structureChecked++;
  }

  // Signature check
  const sig = checkSignature(slug, code);
  if (sig.ok) {
    entry.signatureOk = true;
    entry.status = 'signature_checked';
    sigChecked++;
  } else {
    entry.issue = sig.issue;
    issues++;
  }

  manifest.push(entry);
}

fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/cpp-reference-manifest.json', JSON.stringify(manifest, null, 2));

console.log(`\nC++20 Reference Solution Verification`);
console.log(`=====================================`);
console.log(`Total NeetCode 250 problems: ${slugs.length}`);
console.log(`Files present:              ${added}`);
console.log(`Structure checked:          ${structureChecked}`);
console.log(`Signature checked:          ${sigChecked}`);
console.log(`Compiled:                   0 (pending — requires Docker)`);
console.log(`Runtime tested:             0 (pending — requires Docker)`);
console.log(`Issues:                     ${issues}`);
console.log(`\nManifest written to docs/cpp-reference-manifest.json`);

if (issues > 0) {
  console.log(`\nProblems with issues:`);
  for (const e of manifest.filter(e => e.issue)) {
    console.log(`  ${e.slug}: ${e.issue}`);
  }
}

process.exit(issues > 0 ? 1 : 0);
