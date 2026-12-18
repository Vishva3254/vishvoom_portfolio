'use client';

import { useEffect } from 'react';
import { setPlace, track } from '@/lib/track';

const READING_MS = 2000;

/** Notes which quick view sections stay on screen long enough to be read. */
export default function ReadingTracker({ place }: { place: string }) {
  useEffect(() => {
    setPlace(place);
    const timers = new Map<Element, ReturnType<typeof setTimeout>>();
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        clearTimeout(timers.get(target));
        if (!isIntersecting) continue;
        timers.set(target, setTimeout(() => {
          track('section-read', { section: (target as HTMLElement).dataset.section ?? '' });
          observer.unobserve(target);
        }, READING_MS));
      }
    }, { rootMargin: '-25% 0px -25% 0px' });
    document.querySelectorAll('[data-section]').forEach((section) => observer.observe(section));
    return () => {
      observer.disconnect();
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, [place]);

  return null;
}
