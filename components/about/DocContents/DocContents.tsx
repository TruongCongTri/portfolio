'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './DocContents.module.css';

type DocContentsProps = {
  /** The doc's "## " sections, in order; each id matches a heading in the doc. */
  sections: { id: string; label: string }[];
  /** id of the element wrapping the doc: reading progress runs from its top to its bottom. */
  targetId: string;
  title: string;
  /** Accessible name of the reading-progress bar. */
  progressLabel: string;
  /** Language of the section labels. */
  lang?: string;
};

/** A section counts as "being read" once its heading passes this far down the viewport. */
const ACTIVE_LINE = 0.3;

/**
 * Contents list that follows the reader: highlights the section in view, fills a rail beside the
 * list, and drives a thin reading-progress bar pinned to the top of the viewport.
 */
export default function DocContents({ sections, targetId, title, progressLabel, lang }: DocContentsProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [percent, setPercent] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return;
    const headings = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);

    // Section currently in the URL, so the address is only rewritten when the section changes.
    let hashId: string | null = decodeURIComponent(window.location.hash.slice(1)) || null;
    const syncHash = (id: string | null) => {
      if (id === hashId) return;
      hashId = id;
      const { pathname, search } = window.location;
      // replaceState, not pushState: reading shouldn't fill the back button's history. Keeps Next's
      // router state (history.state) intact.
      window.history.replaceState(window.history.state, '', `${pathname}${search}${id ? `#${id}` : ''}`);
    };

    let frame = 0;
    // The first check runs before the browser has jumped to a #section in the address: only touch the
    // hash once a scroll has happened, so deep links survive.
    let scrolled = false;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const rect = target.getBoundingClientRect();
      // 0 when the doc's top reaches the top of the viewport, 1 when its bottom reaches the bottom.
      const scrollable = rect.height - vh;
      const progress = scrollable > 0 ? Math.min(1, Math.max(0, -rect.top / scrollable)) : rect.top <= 0 ? 1 : 0;

      // Painted directly: no re-render on every scroll frame.
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
      if (railRef.current) railRef.current.style.transform = `scaleY(${progress})`;
      setPercent(Math.round(progress * 100));

      let current: string | null = null;
      for (const h of headings) {
        if (h.getBoundingClientRect().top <= vh * ACTIVE_LINE) current = h.id;
        else break;
      }
      // At the very end the last section may be too short to reach the line: count it as read.
      if (progress >= 1 && headings.length) current = headings[headings.length - 1].id;
      setActiveId(current);
      if (scrolled) syncHash(current);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onScroll = () => {
      scrolled = true;
      schedule();
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, [sections, targetId]);

  const activeIndex = sections.findIndex((s) => s.id === activeId);

  return (
    <>
      <div
        className={styles.bar}
        role="progressbar"
        aria-label={progressLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div ref={barRef} className={styles.barFill} />
      </div>

      <nav className={styles.toc} aria-label={title}>
        <p className={styles.title}>
          <span>{title}</span>
          <span className={styles.percent} aria-hidden>
            {percent}%
          </span>
        </p>

        <div className={styles.list}>
          <span className={styles.rail} aria-hidden>
            <span ref={railRef} className={styles.railFill} />
          </span>
          <ol>
            {sections.map((section, i) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  lang={lang}
                  className={`${styles.link} ${i === activeIndex ? styles.active : i < activeIndex ? styles.read : ''}`}
                  aria-current={i === activeIndex ? 'location' : undefined}
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ol>
        </div>
      </nav>
    </>
  );
}
