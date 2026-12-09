#!/usr/bin/env node
/**
 * Verify C++20 reference solution coverage and structural integrity.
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

const manifest = [];
let added = 0, checked = 0, withCode = 0, withHeadings = 0, issues = 0;

for (const slug of slugs) {
  const refPath = path.join('problems', slug, 'solution.cpp.md');
  const entry = { slug, path: refPath, status: 'missing', hasCode: false, hasHeadings: false, issue: null };

  if (!fs.existsSync(refPath)) {
    entry.issue = 'File not found';
    issues++;
    manifest.push(entry);
    continue;
  }

  added++;
  entry.status = 'added';
  const content = fs.readFileSync(refPath, 'utf-8');

  // Check code fence
  if (content.includes('```cpp')) {
    entry.hasCode = true;
    withCode++;
  } else {
    entry.issue = 'No ```cpp code fence';
    issues++;
  }

  // Check required headings
  const hasApproach = /^## Approach/m.test(content);
  const hasComplexity = /^## Complexity/m.test(content);
  const hasImpl = /^## C\+\+20 Implementation/m.test(content);
  if (hasApproach && hasComplexity && hasImpl) {
    entry.hasHeadings = true;
    withHeadings++;
  } else {
    const missing = [];
    if (!hasApproach) missing.push('Approach');
    if (!hasComplexity) missing.push('Complexity');
    if (!hasImpl) missing.push('C++20 Implementation');
    entry.issue = `Missing headings: ${missing.join(', ')}`;
    if (!entry.issue) issues++;
  }

  if (entry.hasCode && entry.hasHeadings) {
    entry.status = 'statically_checked';
    checked++;
  }

  manifest.push(entry);
}

// Write manifest
fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/cpp-reference-manifest.json', JSON.stringify(manifest, null, 2));

console.log(`\nC++20 Reference Solution Verification`);
console.log(`=====================================`);
console.log(`Total NeetCode 250 problems: ${slugs.length}`);
console.log(`Files present:              ${added}`);
console.log(`With code fence:            ${withCode}`);
console.log(`With required headings:     ${withHeadings}`);
console.log(`Statically checked:         ${checked}`);
console.log(`Issues:                     ${issues}`);
console.log(`Runtime tested:             0 (pending — requires Docker)`);
console.log(`\nManifest written to docs/cpp-reference-manifest.json`);

if (issues > 0) {
  console.log(`\nProblems with issues:`);
  for (const e of manifest.filter(e => e.issue)) {
    console.log(`  ${e.slug}: ${e.issue}`);
  }
}

process.exit(issues > 0 ? 1 : 0);
