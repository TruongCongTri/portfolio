/**
 * Builds the downloadable PDFs of the AI-workflow write-up, one per language:
 *   docs/ai-workflow.md    → public/downloads/ai-workflow-en.pdf
 *   docs/ai-workflow.vi.md → public/downloads/ai-workflow-vi.pdf
 *
 * Renders the Markdown to a print-styled HTML page (same renderer as the site), then prints it with
 * headless Chrome or Edge. Run after editing either doc:  npm run pdfs
 * Set CHROME_PATH to use a browser other than the ones looked for below.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'downloads');

const docs = [
  { lang: 'en', source: 'docs/ai-workflow.md', out: 'ai-workflow-en.pdf' },
  { lang: 'vi', source: 'docs/ai-workflow.vi.md', out: 'ai-workflow-vi.pdf' },
];

// Shown in each page's footer.
const author = readFileSync(path.join(root, 'lib', 'site.ts'), 'utf8').match(/name:\s*'([^']+)'/)?.[1] ?? '';

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  const found = candidates.find((p) => p && existsSync(p));
  if (!found) throw new Error('No Chrome/Edge found: set CHROME_PATH to a Chromium-based browser.');
  return found;
}

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function page({ lang, title, body }) {
  const font = pathToFileURL(path.join(root, 'app', 'fonts', 'PlusJakartaSans-Variable.woff2')).href;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>
  @font-face { font-family: 'Jakarta'; src: url('${font}') format('woff2'); font-weight: 200 800; }
  @page {
    size: A4;
    margin: 18mm 17mm 20mm;
    @bottom-left { content: '${author.replace(/'/g, "\\'")}'; font: 7.5pt 'Jakarta', sans-serif; color: #888; }
    @bottom-right { content: counter(page) ' / ' counter(pages); font: 7.5pt 'Jakarta', sans-serif; color: #888; }
  }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: 'Jakarta', 'Segoe UI', Arial, sans-serif; font-size: 9.5pt; line-height: 1.6; color: #2a2a2a; }
  h1 { margin: 0 0 6mm; font-size: 24pt; font-weight: 600; letter-spacing: -0.03em; line-height: 1.1; color: #111; }
  h2 { margin: 9mm 0 3mm; padding-top: 4mm; border-top: 0.6pt solid #ddd; font-size: 15pt; font-weight: 600; letter-spacing: -0.02em; line-height: 1.2; color: #111; break-after: avoid; }
  h3 { margin: 6mm 0 2mm; font-size: 11.5pt; font-weight: 600; color: #111; break-after: avoid; }
  p, ul, ol, blockquote, pre, table { margin: 0 0 3mm; }
  ul, ol { padding-left: 5mm; }
  li { margin-bottom: 1.2mm; }
  li::marker { color: #999; }
  strong { font-weight: 600; color: #111; }
  a { color: inherit; }
  blockquote { padding: 2.5mm 4mm; border-left: 1.5pt solid #111; background: #f5f5f5; color: #555; font-size: 9pt; break-inside: avoid; }
  blockquote p { margin: 0; }
  li > blockquote { margin: 1.5mm 0 0; }
  code { padding: 0.1em 0.3em; border-radius: 2pt; background: #f0f0f0; font-family: Consolas, 'Cascadia Mono', Menlo, monospace; font-size: 0.88em; }
  pre { padding: 3mm 4mm; border: 0.6pt solid #e4e4e4; border-radius: 3pt; background: #fafafa; line-height: 1.45; white-space: pre; overflow: hidden; break-inside: avoid; }
  pre code { padding: 0; background: none; font-size: 7.4pt; }
  table { width: 100%; border-collapse: collapse; font-size: 8.3pt; line-height: 1.45; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  th, td { padding: 1.8mm 2.4mm; border: 0.6pt solid #e2e2e2; text-align: left; vertical-align: top; }
  th { background: #f3f3f3; font-weight: 600; color: #111; }
</style>
</head>
<body>
<h1>${escapeHtml(title)}</h1>
${body}
</body>
</html>`;
}

const browser = findBrowser();
const work = mkdtempSync(path.join(tmpdir(), 'ai-workflow-pdf-'));
mkdirSync(outDir, { recursive: true });

try {
  for (const doc of docs) {
    const source = readFileSync(path.join(root, doc.source), 'utf8').replace(/\r\n/g, '\n');
    const match = source.match(/^#\s+(.+)\n/);
    const title = match ? match[1].replace(/[`*_]/g, '').trim() : '';
    const markdown = match ? source.slice(match.index + match[0].length) : source;
    const body = renderToStaticMarkup(createElement(Markdown, { remarkPlugins: [remarkGfm] }, markdown));

    const html = path.join(work, `${doc.lang}.html`);
    writeFileSync(html, page({ lang: doc.lang, title, body }), 'utf8');

    const out = path.join(outDir, doc.out);
    execFileSync(
      browser,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-pdf-header-footer',
        `--user-data-dir=${path.join(work, 'profile')}`,
        `--print-to-pdf=${out}`,
        pathToFileURL(html).href,
      ],
      { stdio: 'pipe' },
    );
    if (!existsSync(out)) throw new Error(`Chrome did not write ${out}`);
    console.log(`✓ ${path.relative(root, out)}`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
