#!/usr/bin/env node
/**
 * Verify C++20 reference solution signatures match actual starter code.
 * Extracts the class name and method signatures from solutions and compares
 * against metadata.json starter code.
 *
 * Usage: node scripts/verify-cpp-signatures.mjs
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

function extractCppCode(md) {
  const match = md.match(/```cpp\n([\s\S]*?)```/);
  return match ? match[1] : null;
}

function extractClassName(code) {
  const match = code.match(/class\s+(\w+)\s*\{/);
  return match ? match[1] : null;
}

function extractFunctionName(code) {
  // Look for the main public method (not constructor, not helper)
  const methods = [...code.matchAll(/(?:^|\s+)([\w<>:*&\s]+?)\s+(\w+)\s*\(([^)]*)\)/gm)];
  const publicMethods = methods.filter(m => {
    const name = m[2];
    // Skip constructors, destructors, operator overloads
    if (name.startsWith('~') || name === 'operator') return false;
    // Skip common helpers
    if (name === 'key' || name === 'childCount') return false;
    return true;
  });
  return publicMethods.map(m => m[2]);
}

function getStarterFunctionName(metadata) {
  return metadata.functionName || null;
}

function getStarterClassName(starterCode) {
  const match = starterCode.match(/class\s+(\w+)\s*\{/);
  return match ? match[1] : null;
}

const results = { match: 0, mismatch: 0, ambiguous: 0, missing: 0, total: slugs.length };
const issues = [];

for (const slug of slugs) {
  const refPath = path.join('problems', slug, 'solution.cpp.md');
  if (!fs.existsSync(refPath)) {
    results.missing++;
    issues.push({ slug, issue: 'solution.cpp.md not found' });
    continue;
  }

  const md = fs.readFileSync(refPath, 'utf-8');
  const code = extractCppCode(md);
  if (!code) {
    issues.push({ slug, issue: 'No cpp code block found' });
    results.mismatch++;
    continue;
  }

  const metadata = JSON.parse(fs.readFileSync(path.join('problems', slug, 'metadata.json'), 'utf-8'));
  const starterCode = metadata.starterCode?.cpp || '';
  const expectedFn = metadata.functionName;
  const expectedClass = getStarterClassName(starterCode);

  // Check class name
  const refClass = extractClassName(code);
  const refFunctions = extractFunctionName(code);

  // Classes defined in comments (GuessGame, MountainArray, GraphNode) are provided by the judge,
  // not implemented by the student. The student class is Solution or Codec.
  const starterDefinesClassInComment = /\/\*[\s\S]*?class\s+\w+[\s\S]*?\*\//.test(starterCode);
  let classMatch = !expectedClass || refClass === expectedClass ||
    code.includes(`class ${expectedClass}`) ||
    (starterDefinesClassInComment && (refClass === 'Solution' || refClass === 'Codec'));

  // For serialize/deserialize and similar: Codec class is correct even when functionName is 'solve'
  // because the judge wraps it
  const isCodecProblem = starterCode.includes('class Codec');
  let fnMatch = !expectedFn || refFunctions.includes(expectedFn) || isCodecProblem;

  if (classMatch && fnMatch) {
    results.match++;
  } else {
    const reasons = [];
    if (!classMatch) reasons.push(`class: expected ${expectedClass}, got ${refClass}`);
    if (!fnMatch) reasons.push(`function: expected ${expectedFn}, got [${refFunctions.join(', ')}]`);
    issues.push({ slug, issue: reasons.join('; ') });
    results.mismatch++;
  }
}

console.log('\nC++20 Reference Signature Verification');
console.log('======================================');
console.log(`Total problems:    ${results.total}`);
console.log(`Signatures match:  ${results.match}`);
console.log(`Signature issues:  ${results.mismatch}`);
console.log(`Missing files:     ${results.missing}`);

if (issues.length > 0) {
  console.log(`\nIssues (${issues.length}):`);
  for (const { slug, issue } of issues) {
    console.log(`  ${slug}: ${issue}`);
  }
}

process.exit(results.mismatch > 0 || results.missing > 0 ? 1 : 0);
