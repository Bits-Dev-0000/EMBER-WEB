'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

export default function ScrollManager() {
  const pathname = usePathname();

  useEffect(() => {
    function handle() {
      const hash = window.location.hash;
      if (hash) {
        const id = decodeURIComponent(hash.slice(1));
        const target = document.getElementById(id);
        if (target) {
          target.scrollIntoView();
          return;
        }
      }
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }

    handle();
    window.addEventListener('hashchange', handle);
    return () => window.removeEventListener('hashchange', handle);
  }, [pathname]);

  return null;
}
