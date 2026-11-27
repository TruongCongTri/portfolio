import type { Locale } from '@/lib/i18n/config';

/**
 * Downloadable write-ups for /about/ai-workflow, one per language, served from public/downloads.
 * Drop the files in under these names (or change them here) once the content is ready.
 */
export const aiWorkflowDownloads: Record<Locale, string> = {
  en: '/downloads/ai-workflow-en.pdf',
  vi: '/downloads/ai-workflow-vi.pdf',
};
