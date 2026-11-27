'use client';

import { useEffect, useRef, useState } from 'react';
import PillButton from '@/components/ui/PillButton/PillButton';

type DownloadButtonProps = {
  /** Same-origin file to download, e.g. /downloads/ai-workflow-en.pdf. */
  href: string;
  label: string;
  /** Shown while the file is being fetched. */
  loadingLabel: string;
  /** Shown for a few seconds when the fetch fails (e.g. the file isn't there yet). */
  errorLabel: string;
  variant?: 'outline' | 'solid';
};

type Status = 'idle' | 'loading' | 'error';

const ERROR_RESET_MS = 3000;

/**
 * A pill that downloads a file with a visible loading state. A plain <a download> gives no signal while
 * the file comes in, so this fetches it first, then saves the blob under the file's own name.
 */
export default function DownloadButton({ href, label, loadingLabel, errorLabel, variant = 'outline' }: DownloadButtonProps) {
  const [status, setStatus] = useState<Status>('idle');
  const abortRef = useRef<AbortController | null>(null);
  const resetRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      clearTimeout(resetRef.current);
    },
    [],
  );

  async function download() {
    if (status === 'loading') return;
    clearTimeout(resetRef.current);
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus('loading');

    try {
      const res = await fetch(href, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = decodeURIComponent(href.split('/').pop() ?? 'download');
      document.body.append(a);
      a.click();
      a.remove();
      // Give the browser a moment to start the save before freeing the blob.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus('idle');
    } catch (err) {
      if (controller.signal.aborted) return;
      console.error('Download failed:', href, err);
      setStatus('error');
      resetRef.current = setTimeout(() => setStatus('idle'), ERROR_RESET_MS);
    }
  }

  const text = status === 'loading' ? loadingLabel : status === 'error' ? errorLabel : label;

  return (
    <>
      <PillButton onClick={download} variant={variant} size="lg" loading={status === 'loading'} magnetic>
        {text}
      </PillButton>
      {/* Announces the state change to screen readers */}
      <span role="status" className="sr-only">
        {status === 'loading' ? `${loadingLabel}: ${label}` : status === 'error' ? `${label}: ${errorLabel}` : ''}
      </span>
    </>
  );
}
