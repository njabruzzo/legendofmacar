'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'macar-standalone-'));
try {
  const output = path.join(temp, 'Macar-Underworld.html');
  execFileSync(process.execPath, ['tools/build-first-person.js', output], { cwd: root });
  const html = fs.readFileSync(output, 'utf8');
  const markup = html.replace(/<script>[\s\S]*?<\/script>/g, '');
  const entry = fs.readFileSync(path.join(root, 'first-person.html'), 'utf8');
  const images = entry.match(/src="assets\/first-person\/[^"]+\.webp"/g) || [];
  assert.ok(images.length > 0, 'Entry contains dungeon artwork');
  assert.equal((markup.match(/src="data:image\/webp;base64,/g) || []).length, images.length,
    'Every dungeon image is embedded');
  assert.match(html, /window\.MACAR_BOOK\s*=/);
  assert.match(html, /window\.MACAR_TRACKS\s*=/);
  assert.doesNotMatch(markup, /<script src="|<img[^>]*\bsrc="(?!data:)|<link rel="stylesheet"/,
    'Offline edition requires no external scripts, images or stylesheets');
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
