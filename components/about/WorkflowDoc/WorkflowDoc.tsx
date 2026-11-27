import { Children, isValidElement, type ReactNode } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { headingId } from '@/lib/aiWorkflowDoc';
import styles from './WorkflowDoc.module.css';

/** Plain text of rendered children, for heading ids. */
function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return '';
}

const components: Components = {
  h2: ({ children }) => <h2 id={headingId(textOf(Children.toArray(children)))}>{children}</h2>,
  h3: ({ children }) => <h3 id={headingId(textOf(Children.toArray(children)))}>{children}</h3>,
  // Wide tables scroll sideways inside the column instead of stretching the page.
  table: ({ children }) => (
    <div className={styles.tableWrap}>
      <table>{children}</table>
    </div>
  ),
  a: ({ href, children }) =>
    href?.startsWith('http') ? (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      <a href={href}>{children}</a>
    ),
};

/** The AI-workflow write-up, rendered from Markdown on the server (GitHub-flavoured: tables, task lists…). */
export default function WorkflowDoc({ source, lang }: { source: string; lang?: string }) {
  return (
    <article className={styles.doc} lang={lang}>
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {source}
      </Markdown>
    </article>
  );
}
