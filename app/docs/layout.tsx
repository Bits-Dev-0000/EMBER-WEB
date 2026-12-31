import type { ReactNode } from 'react';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import FlameLogo from '@/components/FlameLogo';
import { REGISTRY_URL } from '@/lib/config';
import { source } from '@/lib/source';

export default function DocsRootLayout({ children }: { children: ReactNode }) {
  const links = [
    { text: 'Docs', url: '/docs', active: 'nested-url' as const },
    { text: 'Install', url: '/install', active: 'url' as const },
    ...(REGISTRY_URL
      ? [{ type: 'main' as const, text: 'Registry ↗', url: REGISTRY_URL, external: true }]
      : []),
  ];

  return (
    <DocsLayout
      tree={source.pageTree}
      nav={{
        title: (
          <span className="flex items-center gap-2">
            <FlameLogo className="h-7 w-7" />
            <span className="text-base font-bold tracking-tight text-white">Ember</span>
          </span>
        ),
        url: '/',
      }}
      links={links}
      themeSwitch={{ enabled: false }}
      sidebar={{ collapsible: true }}
      containerProps={{ className: 'docs-layout-root' }}
    >
      {children}
    </DocsLayout>
  );
}

