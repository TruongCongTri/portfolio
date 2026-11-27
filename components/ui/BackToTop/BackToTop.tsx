'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap, useGSAP } from '@/lib/gsap';
import { scrollToY } from '@/lib/smoothScroll';
import { useMagnetic } from '@/lib/useMagnetic';
import styles from './BackToTop.module.css';

/** Shown once the reader is this many viewport heights down the page. */
const SHOW_AFTER = 0.8;

/**
 * Round "back to top" button in the bottom-right corner, styled like the menu button: it pops in once the
 * page has been scrolled, drifts toward the cursor, and glides back up through Lenis.
 */
export default function BackToTop({ label }: { label: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);

  useMagnetic(ref, { enabled: true, inner: `.${styles.icon}`, innerStrength: 0.15 });

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setVisible(window.scrollY > window.innerHeight * SHOW_AFTER);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  useGSAP(
    () => {
      gsap.to(ref.current, {
        autoAlpha: visible ? 1 : 0,
        scale: visible ? 1 : 0.75,
        duration: 0.4,
        ease: 'expo.out',
      });
    },
    { dependencies: [visible] },
  );

  function toTop() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Longer pages get a slightly longer glide, capped so it never drags.
    const duration = reduce ? 0 : Math.min(1.8, 0.8 + window.scrollY / 8000);
    scrollToY(0, { duration });
  }

  return (
    <button
      ref={ref}
      type="button"
      className={styles.button}
      onClick={toTop}
      aria-label={label}
      title={label}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
    >
      <svg className={styles.icon} width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
        <path d="M10 16V4M10 4L4.5 9.5M10 4l5.5 5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
