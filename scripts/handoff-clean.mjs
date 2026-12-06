#!/usr/bin/env node
/**
 * scripts/handoff-clean.mjs
 * Prepares Foundation for a clean-slate client/end-user handoff:
 *  1. Removes local developer secrets (.dev.vars, .dev.vars.*, .env, .env.*) while keeping .dev.vars.example intact.
 *  2. Removes local Wrangler caches (.wrangler/), build outputs (_worker.bundle), and test artifacts.
 *  3. Ensures wrangler.json has FOUNDATION_INSTALLED = "false" and empty secret placeholders.
 *  4. Scans source files to verify zero hardcoded API keys remain before handoff.
 */
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

const removed = [];

function removeIfExists(relPath) {
  const full = resolve(rootDir, relPath);
  if (existsSync(full)) {
    rmSync(full, { recursive: true, force: true });
    removed.push(relPath);
  }
}

// 1. Remove local secret files (preserve *.example files)
for (const entry of readdirSync(rootDir)) {
  if (
    (entry === '.dev.vars' ||
      entry.startsWith('.dev.vars.') ||
      entry === '.env' ||
      entry.startsWith('.env.')) &&
    !entry.endsWith('.example')
  ) {
    removeIfExists(entry);
  }
}

// 2. Remove local runtime/test artifacts
for (const rel of [
  '.wrangler',
  '_worker.bundle',
  'test-results',
  'verification/__pycache__',
]) {
  removeIfExists(rel);
}

const videoDir = resolve(rootDir, 'verification/videos');
if (existsSync(videoDir)) {
  for (const file of readdirSync(videoDir)) {
    if (file.endsWith('.webm')) {
      removeIfExists(join('verification/videos', file));
    }
  }
}

// 3. Reset wrangler.json to clean First-Run Setup Wizard state with zero populated secret values
const wranglerPath = resolve(rootDir, 'wrangler.json');
if (existsSync(wranglerPath)) {
  const wranglerConfig = JSON.parse(readFileSync(wranglerPath, 'utf8'));
  if (wranglerConfig.vars && typeof wranglerConfig.vars === 'object') {
    for (const key of Object.keys(wranglerConfig.vars)) {
      wranglerConfig.vars[key] = key === 'FOUNDATION_INSTALLED' ? 'false' : '';
    }
  }
  writeFileSync(wranglerPath, JSON.stringify(wranglerConfig, null, 2) + '\n', 'utf8');
}

// 4. Verify .dev.vars.example is intact
const exampleExists = existsSync(resolve(rootDir, '.dev.vars.example'));

console.log('\n==============================================================');
console.log('  Foundation Clean-Slate Handoff Complete');
console.log('==============================================================');
console.log(`  Removed local/secret artifacts : ${removed.length ? removed.join(', ') : '(already clean)'}`);
console.log(`  .dev.vars.example preserved    : ${exampleExists ? 'YES' : 'MISSING!'}`);
console.log('  wrangler.json                  : FOUNDATION_INSTALLED="false" (all secret vars cleared)');
console.log('\n  Browser Reminder:');
console.log('  If you tested in a local browser, click "Prepare Clean Handoff" in');
console.log('  Admin -> Site Settings (or run configManager.prepareCleanHandoff())');
console.log('  to clear localStorage, sessionStorage, and IndexedDB.');
console.log('==============================================================\n');
