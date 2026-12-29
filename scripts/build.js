// Checks that every local file a page refers to exists, then copies public/ to dist/.
// Pages are copied unchanged unless SITE_URL is set.
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'public'), output = join(root, 'dist');
if (existsSync(join(root, '.env'))) process.loadEnvFile(join(root, '.env'));

const files = readdirSync(source, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name));
const problems = [];
let links = 0;
for (const file of files.filter(name => /\.(html|css)$/.test(name))) {
  const text = readFileSync(file, 'utf8');
  const found = file.endsWith('.html')
    ? [...text.matchAll(/\b(?:href|src)="([^"]*)"/g), ...text.matchAll(/og:image" content="([^"]*)"/g)]
    : [...text.matchAll(/url\(["']?([^"')]+)/g)];
  for (const [, link] of found) {
    if (/^([a-z]+:|\/\/|%23)/i.test(link)) continue;
    links++;
    const [path, hash] = link.split('#');
    const target = path ? resolve(dirname(file), path.split('?')[0]) : file;
    const from = relative(source, file);
    if (!existsSync(target)) problems.push(`${from}: missing ${link}`);
    else if (hash && !readFileSync(target, 'utf8').includes(`id="${hash}"`)) problems.push(`${from}: no section ${link}`);
  }
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`Checked ${files.length} files and ${links} local links: nothing missing.`);

if (!process.argv.includes('--check')) {
  const setting = name => {
    const value = (process.env[name] || '').trim();
    if (value && !/^https:\/\/[^\s"<>]+$/.test(value)) { console.error(`${name} must be a full https:// address.`); process.exit(1); }
    return value;
  };
  const site = setting('SITE_URL').replace(/\/+$/, '');
  const change = (file, before, after) => {
    const text = readFileSync(file, 'utf8');
    if (!text.includes(before)) { console.error(`${relative(output, file)}: could not find ${before}`); process.exit(1); }
    writeFileSync(file, text.replace(before, () => after));
  };
  rmSync(output, { recursive: true, force: true });
  cpSync(source, output, { recursive: true });
  if (site) for (const name of readdirSync(output).filter(n => n.endsWith('.html')))
    change(join(output, name), 'og:image" content="images/', `og:image" content="${site}/images/`);
  console.log('Built dist/.');
}
