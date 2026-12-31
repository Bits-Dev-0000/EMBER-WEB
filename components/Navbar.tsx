'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import FlameLogo from './FlameLogo';
import { REGISTRY_URL } from '@/lib/config';

function navClass(active: boolean) {
  return `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
    active ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
  }`;
}

export default function Navbar() {
  const pathname = usePathname() ?? '/';
  const docsActive = pathname === '/docs' || pathname.startsWith('/docs/');
  const installActive = pathname === '/install' || pathname.startsWith('/install/');

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Ember home">
          <FlameLogo className="h-8 w-8" />
          <span className="text-lg font-bold tracking-tight text-white">Ember</span>
        </Link>

        <nav className="flex items-center gap-1" aria-label="Primary">
          <Link href="/docs" className={navClass(docsActive)}>
            Docs
          </Link>
          <Link href="/install" className={navClass(installActive)}>
            Install
          </Link>
          {REGISTRY_URL && (
            <a
              href={REGISTRY_URL}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-zinc-100"
            >
              Registry <span aria-hidden="true">↗</span>
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}
