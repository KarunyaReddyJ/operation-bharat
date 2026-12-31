#!/usr/bin/env node
/**
 * Validates the Issue #14 Markdown traceability matrix.
 * Run: node scripts/validate-issue14-traceability.mjs
 * This intentionally validates references and required metadata, not whether
 * a test's assertions are sufficient or whether visual acceptance is achieved.
 */
import fs from 'node:fs';
import path from 'node:path';

const matrixPath = 'art_skills/issue14-traceability-matrix.md';
const source = fs.readFileSync(matrixPath, 'utf8');
const lines = source.split(/\r?\n/);
const headerIndex = lines.findIndex((line) => line.startsWith('| ID |'));
if (headerIndex < 0) {
  console.error(`Missing matrix header in ${matrixPath}`);
  process.exit(1);
}

const headers = lines[headerIndex].split('|').map((value) => value.trim()).filter(Boolean);
const required = [
  'ID', 'Contract', 'Implementation source', 'Level', 'Setup', 'Action',
  'Expected result / assertion', 'Evidence', 'Severity',
  'Test name / manual review reason', 'Status'
];
const missingHeaders = required.filter((name) => !headers.includes(name));
if (missingHeaders.length) {
  console.error(`Missing required columns: ${missingHeaders.join(', ')}`);
  process.exit(1);
}

const idIndex = headers.indexOf('ID');
const testIndex = headers.indexOf('Test name / manual review reason');
const statusIndex = headers.indexOf('Status');
const rows = [];
for (let i = headerIndex + 2; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line.startsWith('|')) continue;
  const cells = line.split('|').map((value) => value.trim()).filter(Boolean);
  if (cells.length !== headers.length) {
    console.error(`Row ${i + 1}: expected ${headers.length} cells, got ${cells.length}`);
    process.exitCode = 1;
    continue;
  }
  rows.push({ line: i + 1, cells });
}

const ids = new Map();
for (const row of rows) {
  const id = row.cells[idIndex];
  if (!/^[A-Z]+-[A-Z0-9]+-\d{2}$/.test(id)) {
    console.error(`Row ${row.line}: invalid requirement ID "${id}" (expected AREA-TOPIC-NN)`);
    process.exitCode = 1;
  }
  if (ids.has(id)) {
    console.error(`Duplicate requirement ID ${id} at rows ${ids.get(id)} and ${row.line}`);
    process.exitCode = 1;
  } else ids.set(id, row.line);

  for (const [index, name] of headers.entries()) {
    if (!row.cells[index] || /^(TBD|N\/A|-)$/i.test(row.cells[index])) {
      console.error(`Row ${row.line}: required field "${name}" is blank/TBD`);
      process.exitCode = 1;
    }
  }

  const testRef = row.cells[testIndex];
  const status = row.cells[statusIndex].toLowerCase();
  const manual = testRef.toLowerCase().includes('manual review') || status.includes('manual');
  if (manual) continue;

  const testNameMatch = testRef.match(/`([^\`]+)`/);
  if (!testNameMatch) {
    console.error(`Row ${row.line}: test reference must be an exact backticked test title or explicit Manual review reason`);
    process.exitCode = 1;
    continue;
  }
  const testName = testNameMatch[1];
  const testFiles = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(spec|test)\.[cm]?[jt]sx?$/.test(entry.name)) testFiles.push(full);
    }
  };
  walk('tests');
  const exists = testFiles.some((file) => fs.readFileSync(file, 'utf8').includes(`test('${testName}'`) || fs.readFileSync(file, 'utf8').includes(`test("${testName}"`));
  if (!exists) {
    console.error(`Row ${row.line}: test title not found in tests/: ${testName}`);
    process.exitCode = 1;
  }
}

if (process.exitCode) {
  console.error(`Issue #14 matrix validation failed (${rows.length} rows)`);
  process.exit(1);
}
console.log(`Issue #14 matrix validation passed: ${rows.length} unique rows, required fields present, references checked.`);
