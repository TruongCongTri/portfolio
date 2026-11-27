import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Locale } from '@/lib/i18n/config';

/**
 * The /about/ai-workflow write-up, kept as Markdown in docs/: ai-workflow.md is the English version, and
 * ai-workflow.<locale>.md a translation. A locale without its own file falls back to English.
 * Read at build time (the page is prerendered), so the files don't ship with the server.
 */
const DOCS_DIR = path.join(process.cwd(), 'docs');

export type AiWorkflowDoc = {
  /** Text of the leading "# " heading. */
  title: string;
  /** Everything after it. */
  body: string;
  /** The "## " sections, for the table of contents. */
  sections: { id: string; label: string }[];
  /** Language the content is actually in (differs from the page's when it fell back to English). */
  lang: Locale;
};

async function readDoc(locale: Locale) {
  if (locale !== 'en') {
    try {
      return { source: await readFile(path.join(DOCS_DIR, `ai-workflow.${locale}.md`), 'utf8'), lang: locale };
    } catch {
      // No translation yet: use the English version.
    }
  }
  return { source: await readFile(path.join(DOCS_DIR, 'ai-workflow.md'), 'utf8'), lang: 'en' as Locale };
}

export async function getAiWorkflowDoc(locale: Locale): Promise<AiWorkflowDoc> {
  const { source, lang } = await readDoc(locale);
  const text = source.replace(/\r\n/g, '\n');
  const match = text.match(/^#\s+(.+)\n/);
  const title = match ? stripInline(match[1]) : '';
  const body = match ? text.slice(match.index! + match[0].length) : text;

  // Skip fenced code so a "## " inside an example isn't taken for a section.
  const sections = [...body.replace(/^```[\s\S]*?^```/gm, '').matchAll(/^##\s+(.+)$/gm)].map(([, raw]) => {
    const label = stripInline(raw);
    return { id: headingId(label), label };
  });

  return { title, body, sections, lang };
}

/** Drops inline Markdown (code ticks, emphasis, links) from a heading. */
function stripInline(s: string) {
  return s
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_]/g, '')
    .trim();
}

/** Anchor id for a heading: ASCII, lowercase, dashes ("Năng lực" → "nang-luc"). */
export function headingId(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
