#!/usr/bin/env node
/**
 * Verify C++20 reference solution signatures against starter code.
 *
 * Checks: class name, method name, parameter types, return type.
 * Reports: verified, ambiguous (custom class harness), mismatched.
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

/** Extract the primary method signature from starter code (ignoring comment-defined classes). */
function extractStarterSignature(starterCode) {
  // Remove block comments (which define helper classes like TreeNode, ListNode, etc.)
  const withoutComments = starterCode.replace(/\/\*[\s\S]*?\*\//g, '');
  // Find class name
  const classMatch = withoutComments.match(/class\s+(\w+)\s*(?::\s*public\s+\w+\s*)?\{/);
  const className = classMatch ? classMatch[1] : null;
  // Find methods inside the class — look for return_type methodName(params)
  const methodRe = /^\s*([\w<>:,*& ]+?)\s+(\w+)\s*\(([^)]*)\)\s*\{?$/gm;
  const methods = [];
  let m;
  while ((m = methodRe.exec(withoutComments)) !== null) {
    const retType = m[1].trim();
    const name = m[2];
    const params = m[3].trim();
    // Skip constructors and destructors
    if (name === className || name.startsWith('~')) continue;
    methods.push({ retType, name, params });
  }
  return { className, methods };
}

/** Extract the same from the reference solution code. */
function extractRefSignature(code) {
  // Find the last class (which should be Solution or the main class)
  const classes = [...code.matchAll(/class\s+(\w+)\s*(?::\s*public\s+\w+\s*)?\{/g)];
  // Look for public methods in the last (outermost) class
  const methodRe = /^\s*([\w<>:,*& ]+?)\s+(\w+)\s*\(([^)]*)\)\s*(?:override\s*)?\{?$/gm;
  const methods = [];
  let m;
  while ((m = methodRe.exec(code)) !== null) {
    const retType = m[1].trim();
    const name = m[2];
    const params = m[3].trim();
    if (classes.some(c => c[1] === name) || name.startsWith('~')) continue;
    methods.push({ retType, name, params });
  }
  const classNames = classes.map(c => c[1]);
  return { classNames, methods };
}

function normalizeType(t) {
  return t.replace(/\s+/g, ' ').replace(/\s*&\s*/g, '& ').replace(/\s*\*\s*/g, '* ').trim();
}

function typesMatch(a, b) {
  return normalizeType(a) === normalizeType(b);
}

const counts = { verified: 0, ambiguous: 0, mismatch: 0, missing: 0 };
const details = [];

for (const slug of slugs) {
  const refPath = path.join('problems', slug, 'solution.cpp.md');
  if (!fs.existsSync(refPath)) {
    counts.missing++;
    details.push({ slug, status: 'missing', reason: 'No solution.cpp.md' });
    continue;
  }

  const md = fs.readFileSync(refPath, 'utf-8');
  const code = extractCppCode(md);
  if (!code) {
    counts.mismatch++;
    details.push({ slug, status: 'mismatch', reason: 'No cpp code block' });
    continue;
  }

  const metadata = JSON.parse(fs.readFileSync(path.join('problems', slug, 'metadata.json'), 'utf-8'));
  const starterCode = metadata.starterCode?.cpp || '';
  const expectedFn = metadata.functionName;

  const starter = extractStarterSignature(starterCode);
  const ref = extractRefSignature(code);

  // Custom class harness (Codec, etc.) — can't fully verify without compilation
  const isCodecProblem = starterCode.includes('class Codec');
  const isCommentClass = /\/\*[\s\S]*?class\s+\w+[\s\S]*?\*\//.test(starterCode);

  // Check if the expected function exists in the reference
  const starterMethod = starter.methods.find(m => m.name === expectedFn);
  const refMethod = ref.methods.find(m => m.name === expectedFn);

  if (isCodecProblem) {
    // Codec problems: just check Codec class exists
    if (ref.classNames.includes('Codec')) {
      counts.ambiguous++;
      details.push({ slug, status: 'ambiguous', reason: 'Codec class present; full compatibility requires compilation' });
    } else {
      counts.mismatch++;
      details.push({ slug, status: 'mismatch', reason: 'Missing Codec class' });
    }
    continue;
  }

  if (!starterMethod) {
    // Can't extract the expected method from starter (complex syntax, macros, etc.)
    if (refMethod || ref.methods.some(m => m.name === expectedFn)) {
      counts.ambiguous++;
      details.push({ slug, status: 'ambiguous', reason: `Method ${expectedFn} found in ref but starter parse failed` });
    } else if (isCommentClass && ref.classNames.includes('Solution')) {
      // Comment-defined helper class + Solution — common pattern
      counts.ambiguous++;
      details.push({ slug, status: 'ambiguous', reason: 'Solution class with comment-defined helper; needs compilation' });
    } else {
      counts.ambiguous++;
      details.push({ slug, status: 'ambiguous', reason: `Cannot parse starter signature for ${expectedFn}` });
    }
    continue;
  }

  if (!refMethod) {
    counts.mismatch++;
    details.push({ slug, status: 'mismatch', reason: `Missing method ${expectedFn}` });
    continue;
  }

  // Compare return type and parameter types
  const retMatch = typesMatch(starterMethod.retType, refMethod.retType);
  const paramsMatch = typesMatch(starterMethod.params, refMethod.params);

  if (retMatch && paramsMatch) {
    counts.verified++;
    details.push({ slug, status: 'verified' });
  } else {
    const reasons = [];
    if (!retMatch) reasons.push(`return: starter=${starterMethod.retType} ref=${refMethod.retType}`);
    if (!paramsMatch) reasons.push(`params: starter=(${starterMethod.params}) ref=(${refMethod.params})`);
    counts.mismatch++;
    details.push({ slug, status: 'mismatch', reason: reasons.join('; ') });
  }
}

console.log('\nC++20 Signature Verification');
console.log('===========================');
console.log(`Total:     ${slugs.length}`);
console.log(`Verified:  ${counts.verified} (name + return type + params match starter)`);
console.log(`Ambiguous: ${counts.ambiguous} (custom class / unparseable — needs compilation)`);
console.log(`Mismatch:  ${counts.mismatch}`);
console.log(`Missing:   ${counts.missing}`);

if (counts.mismatch > 0) {
  console.log(`\nMismatches:`);
  for (const d of details.filter(d => d.status === 'mismatch')) {
    console.log(`  ${d.slug}: ${d.reason}`);
  }
}
if (counts.ambiguous > 0) {
  console.log(`\nAmbiguous (${counts.ambiguous} — require compilation to fully verify):`);
  let shown = 0;
  for (const d of details.filter(d => d.status === 'ambiguous')) {
    if (shown < 10) console.log(`  ${d.slug}: ${d.reason}`);
    shown++;
  }
  if (shown < counts.ambiguous) console.log(`  ... and ${counts.ambiguous - shown} more`);
}

// Write detailed results
fs.writeFileSync('docs/cpp-signature-verification.json', JSON.stringify(details, null, 2));
console.log(`\nDetails: docs/cpp-signature-verification.json`);

process.exit(counts.mismatch > 0 ? 1 : 0);
