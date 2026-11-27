import type { Metadata } from 'next';
import { aiWorkflowDownloads } from '@/lib/aiWorkflow';
import { getAiWorkflowDoc } from '@/lib/aiWorkflowDoc';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { getLocale } from '@/lib/i18n/server';
import { pageMetadata } from '@/lib/seo';
import { site } from '@/lib/site';
import SplitReveal from '@/components/ui/SplitReveal/SplitReveal';
import DownloadButton from '@/components/about/DownloadButton/DownloadButton';
import DocContents from '@/components/about/DocContents/DocContents';
import WorkflowDoc from '@/components/about/WorkflowDoc/WorkflowDoc';
import BackToTop from '@/components/ui/BackToTop/BackToTop';
import Footer from '@/components/layout/Footer/Footer';
import styles from './page.module.css';

const DOC_ID = 'ai-workflow-doc';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const doc = await getAiWorkflowDoc(locale);
  return pageMetadata({
    locale,
    path: '/about/ai-workflow',
    title: t.aiWorkflow.label,
    shareTitle: `${doc.title} — ${site.name}`,
    description: t.aiWorkflow.description,
  });
}

/**
 * How AI agents fit into my workflow: the write-up in docs/ai-workflow*.md rendered as a page, with a
 * contents list and the same write-up to download in either language.
 */
export default async function AiWorkflowPage() {
  const locale = await getLocale();
  const t = getDictionary(locale).aiWorkflow;
  const doc = await getAiWorkflowDoc(locale);
  const fellBack = doc.lang !== locale;

  return (
    <>
      <main className={styles.main}>
        <header className={styles.header}>
          <div lang={doc.lang}>
            <SplitReveal as="h1" className={styles.title} split="words" on="load" delay={0.2}>
              {doc.title}
            </SplitReveal>
          </div>

          <div className={styles.downloads}>
            <span className={styles.downloadsLabel}>{t.download}</span>
            <DownloadButton
              href={aiWorkflowDownloads.en}
              label={t.downloadEn}
              loadingLabel={t.downloading}
              errorLabel={t.downloadFailed}
              variant="solid"
            />
            <DownloadButton
              href={aiWorkflowDownloads.vi}
              label={t.downloadVi}
              loadingLabel={t.downloading}
              errorLabel={t.downloadFailed}
            />
          </div>
        </header>

        <div className={styles.layout}>
          <DocContents sections={doc.sections} targetId={DOC_ID} title={t.contents} progressLabel={t.readingProgress} lang={doc.lang} />

          <div id={DOC_ID} className={styles.content}>
            {fellBack && t.translationPending && <p className={styles.notice}>{t.translationPending}</p>}
            <WorkflowDoc source={doc.body} lang={doc.lang} />
          </div>
        </div>
      </main>
      <BackToTop label={t.backToTop} />
      <Footer />
    </>
  );
}
