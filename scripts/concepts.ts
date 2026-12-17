/**
 * Prints the concept preview address of every draft (`draft: true`), e.g. for the deploy log:
 *   npm run concepts
 * Reads the front matter roughly (no YAML parser); the build itself uses the real schema.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { conceptPath, slugOf } from '../src/lib/concept.ts';

const SITE = 'https://tislars.github.io/';
const dir = new URL('../src/content/posts/', import.meta.url);

const drafts = readdirSync(dir)
  .filter((file) => file.endsWith('.md'))
  .sort()
  .flatMap((file) => {
    const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(new URL(file, dir), 'utf8'))?.[1] ?? '';
    if (!/^draft:\s*true\s*$/m.test(front)) return [];
    const title = /^title:\s*["']?(.*?)["']?\s*$/m.exec(front)?.[1] ?? file;
    return [`- ${title} (${file}): ${SITE}${conceptPath(slugOf(file))}`];
  });

console.log(drafts.length ? `Concepten:\n${drafts.join('\n')}` : 'Geen concepten.');
