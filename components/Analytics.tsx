'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { reportTime, resumeTime, send, setTrackingOff, track } from '@/lib/track';

function describeLink(link: HTMLAnchorElement) {
  const { protocol, pathname, host, origin } = new URL(link.href);
  if (pathname.endsWith('.pdf')) {
    track('cv', { language: pathname.includes('_FR') ? 'French' : 'English', action: link.hasAttribute('download') ? 'download' : 'open' });
  } else if (protocol === 'mailto:' || protocol === 'tel:') {
    track('contact', { by: protocol === 'tel:' ? 'phone' : 'email' });
  } else if (!link.href.startsWith(origin) || origin !== window.location.origin) {
    track('link', { to: host.replace(/^www\./, '') });
  }
}

export default function Analytics() {
  const path = usePathname();
  useEffect(() => track('page', { path }), [path]);

  useEffect(() => {
    // Open the site once with ?notrack to leave your own visits out
    if (new URLSearchParams(window.location.search).has('notrack')) setTrackingOff(true);

    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (link) describeLink(link);
    };
    const onLeave = () => {
      reportTime();
      send();
    };
    const onVisibility = () => (document.visibilityState === 'visible' ? resumeTime() : onLeave());

    document.addEventListener('click', onClick, true);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onLeave);
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onLeave);
    };
  }, []);

  return null;
}
