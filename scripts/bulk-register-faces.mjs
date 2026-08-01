#!/usr/bin/env node
/**
 * Bulk-registers student face photos through the API, so a whole class can be
 * enrolled from an exported photo dataset instead of one camera capture at a time.
 *
 * Expects one sub-folder per student, named after the student's username
 * (case-insensitive) - the layout Teachable Machine's "Download samples" produces:
 *
 *   photos/
 *     Rady/      1.png 2.png ...
 *     Yon/       ...
 *
 * Usage:
 *   node scripts/bulk-register-faces.mjs <photos-dir> [options]
 *
 * Options:
 *   --api <url>        API base URL          (default http://localhost:3001/api/v1)
 *   --username <name>  Admin login           (default admin)
 *   --password <pass>  Admin password        (default Admin@12345)
 *   --per-student <n>  Max photos per student (default 5)
 *   --dry-run          Report what would happen without uploading
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import { basename, join } from 'node:path';

const IMAGE_EXT = /\.(jpe?g|png|webp)$/i;
const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

function parseArgs(argv) {
  const opts = {
    api: 'http://localhost:3001/api/v1',
    username: 'admin',
    password: 'Admin@12345',
    perStudent: 5,
    dryRun: false,
  };
  const positional = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--api') opts.api = argv[++i];
    else if (arg === '--username') opts.username = argv[++i];
    else if (arg === '--password') opts.password = argv[++i];
    else if (arg === '--per-student') opts.perStudent = Number(argv[++i]);
    else positional.push(arg);
  }

  opts.dir = positional[0];
  return opts;
}

async function login(api, username, password) {
  const res = await fetch(`${api}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) throw new Error(`Login failed (${res.status}): ${await res.text()}`);
  const body = await res.json();
  const token = body.accessToken ?? body.data?.accessToken;
  if (!token) throw new Error('Login response contained no access token');
  return token;
}

async function fetchStudents(api, token) {
  const byUsername = new Map();
  const limit = 100; // API caps page size at 100, so walk the pages.

  for (let page = 1; ; page++) {
    const res = await fetch(`${api}/users?role=STUDENT&limit=${limit}&page=${page}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`Could not list students (${res.status}): ${await res.text()}`);

    const body = await res.json();
    const items = body.data?.items ?? body.items ?? [];
    for (const u of items) byUsername.set(u.username.toLowerCase(), u);

    const meta = body.data?.meta ?? body.meta;
    if (items.length < limit || (meta && page >= meta.totalPages)) break;
  }

  return byUsername;
}

async function imagesIn(dir, limit) {
  const entries = await readdir(dir);
  return entries
    .filter((name) => IMAGE_EXT.test(name))
    .sort()
    .slice(0, limit)
    .map((name) => join(dir, name));
}

async function uploadFace(api, token, studentId, file) {
  const ext = file.split('.').pop().toLowerCase();
  const form = new FormData();
  form.append('image', new Blob([await readFile(file)], { type: MIME[ext] ?? 'image/jpeg' }), basename(file));

  const res = await fetch(`${api}/students/${studentId}/face`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  if (!res.ok) {
    let detail = await res.text();
    try {
      detail = JSON.parse(detail).message ?? detail;
    } catch {
      /* keep raw body */
    }
    throw new Error(detail);
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.dir) {
    console.error('Usage: node scripts/bulk-register-faces.mjs <photos-dir> [--api url] [--per-student n] [--dry-run]');
    process.exit(1);
  }

  const token = await login(opts.api, opts.username, opts.password);
  const students = await fetchStudents(opts.api, token);

  const labels = [];
  for (const entry of await readdir(opts.dir)) {
    if (entry.startsWith('.')) continue;
    if ((await stat(join(opts.dir, entry))).isDirectory()) labels.push(entry);
  }

  if (labels.length === 0) {
    console.error(`No sub-folders found in ${opts.dir} - expected one folder per student.`);
    process.exit(1);
  }

  let registered = 0;
  const skipped = [];
  const failures = [];

  for (const label of labels.sort()) {
    const student = students.get(label.toLowerCase());
    if (!student) {
      skipped.push(label);
      console.log(`${label}: no student with username "${label.toLowerCase()}" - skipped`);
      continue;
    }

    const files = await imagesIn(join(opts.dir, label), opts.perStudent);
    if (files.length === 0) {
      console.log(`${label}: no images found - skipped`);
      continue;
    }

    if (opts.dryRun) {
      console.log(`${label} -> ${student.username}: would upload ${files.length} photo(s)`);
      continue;
    }

    let ok = 0;
    for (const file of files) {
      try {
        await uploadFace(opts.api, token, student.id, file);
        ok++;
        registered++;
      } catch (error) {
        failures.push(`${label}/${basename(file)}: ${error.message}`);
      }
    }
    console.log(`${label} -> ${student.username}: registered ${ok}/${files.length}`);
  }

  console.log(`\n${opts.dryRun ? 'Dry run complete.' : `Done - ${registered} face photo(s) registered.`}`);
  if (skipped.length) console.log(`No matching student for: ${skipped.join(', ')}`);
  if (failures.length) {
    console.log(`\n${failures.length} photo(s) rejected (usually no detectable face):`);
    for (const f of failures) console.log(`  ${f}`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
