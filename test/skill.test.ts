// SPDX-License-Identifier: MIT
// @vitest-environment node
// The integration skill (skills/user-reactions/) must say what the README and the spec say:
// the same snippet, the current version, and only attributes and types that exist.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

const NAME = 'user-reactions';
const dir = `skills/${NAME}`;
const skill = read(`${dir}/SKILL.md`);
const files = [`${dir}/SKILL.md`, ...readdirSync(join(root, dir, 'references')).map((f) => `${dir}/references/${f}`)];
const spec = read('docs/widget.md');
const version: string = JSON.parse(read('package.json')).version;
const minor = version.split('.').slice(0, 2).join('.');

/** The cells of one column of the spec's Attributes table. */
function attributeTable(): { name: string; values: string }[] {
  const table = spec.split('### Attributes')[1]!.split('\n### ')[0]!;
  return [...table.matchAll(/^\| `([a-z-]+)` \| [^|]* \| ([^|]*) \|/gm)].map((m) => ({ name: m[1]!, values: m[2]! }));
}

it('has frontmatter that follows the Agent Skills format', () => {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(skill);
  expect(m, 'SKILL.md starts with YAML frontmatter').not.toBeNull();
  const front = parse(m![1]!) as { name: string; description: string; metadata: Record<string, string> };
  expect(front.name).toBe(NAME); // must match the folder's name
  expect(front.name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  expect(front.name.length).toBeLessThanOrEqual(64);
  expect(front.description.length).toBeGreaterThan(0);
  expect(front.description.length).toBeLessThanOrEqual(1024);
  expect(front.metadata['widget-version']).toBe(minor);
  expect(skill.split('\n').length).toBeLessThan(500);
});

it('holds no scripts and links only to files that exist', () => {
  expect(readdirSync(join(root, dir)).sort()).toEqual(['SKILL.md', 'references']);
  for (const file of files) expect(file).toMatch(/\.md$/);
  for (const [, target] of skill.matchAll(/\]\((?!https?:)([^)#]+)/g)) {
    expect(existsSync(join(root, dir, target!)), target).toBe(true);
  }
});

it('loads the current minor version in every script address', () => {
  for (const file of files) {
    const versions = [...read(file).matchAll(/@user-reactions\/widget@([0-9][^/"'\s]*)/g)].map((m) => m[1]);
    for (const v of versions) expect(v, file).toBe(minor);
  }
  expect(skill).toContain(`@user-reactions/widget@${minor}/dist/user-reactions.js`);
});

it('shows the install snippet of the README, with the version as a range', () => {
  const snippet = (text: string) => /```html\n(<script src="https:\/\/cdn\.jsdelivr[\s\S]*?<\/user-reactions>)\n```/.exec(text)?.[1];
  const readme = snippet(read('README.md'));
  expect(readme).toBeDefined();
  expect(snippet(skill)).toBe(readme!.replace(`@${version}/`, `@${minor}/`));
});

it('uses only attributes the spec lists', () => {
  const known = new Set(attributeTable().map((a) => a.name));
  expect(known.size).toBeGreaterThan(10);
  // What a framework adds to a tag: a list key, and class in the type declaration.
  const framework = new Set(['key']);
  let seen = 0;
  for (const file of files) {
    for (const [tag] of read(file).matchAll(/<user-reactions\s[^>]*>/g)) {
      for (const [, raw] of tag.matchAll(/\s([:[@]?[A-Za-z][A-Za-z.-]*\]?)=/g)) {
        const name = raw!.replace(/^:|^\[attr\.|\]$/g, '');
        if (framework.has(name)) continue;
        expect(known.has(name), `${name} in ${file}`).toBe(true);
        seen++;
      }
    }
  }
  expect(seen).toBeGreaterThan(20);
  // Attributes named in the text.
  for (const [, name] of skill.matchAll(/\*\*`([a-z-]+)`\*\*/g)) expect(known.has(name!), name).toBe(true);
});

it('lists the types and comment modes of the spec', () => {
  const values = (attribute: string) =>
    [...attributeTable().find((a) => a.name === attribute)!.values.matchAll(/`([a-z-]+)`/g)].map((m) => m[1]).sort();
  const table = skill.split('The user wants to know')[1]!.split('\n\n')[0]!;
  const types = [...table.matchAll(/^\|[^|]*\| `([a-z]+)` \|/gm)].map((m) => m[1]).sort();
  expect(types).toEqual(values('type'));
  const line = skill.split('**`comment`**')[1]!.split('\n')[0]!;
  const modes = [...line.matchAll(/`(off|optional|on-negative)`/g)].map((m) => m[1]);
  expect([...new Set(modes)].sort()).toEqual(values('comment'));
  // The TypeScript declaration for React names the same types.
  const declared = /type: ([^;]+);/.exec(read(`${dir}/references/frameworks.md`))![1]!;
  expect([...declared.matchAll(/"([a-z]+)"/g)].map((m) => m[1]).sort()).toEqual(values('type'));
});
