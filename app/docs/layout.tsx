import type { ReactNode } from 'react';
import type { Item, Node, Root } from 'fumadocs-core/page-tree';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import FlameLogo from '@/components/FlameLogo';
import { REGISTRY_URL } from '@/lib/config';
import { BOOK_CHAPTERS } from '@/lib/docs';
import { source } from '@/lib/source';

function withBookGroups(tree: Root): Root {
  const grouped = new Map<string, { label: string; slugs: string[] }>();
  const groupedSlugs = new Set<string>();

  for (const chapter of BOOK_CHAPTERS) {
    const first = chapter.docs[0];
    if (!first || !/^\d+\.\d+/.test(first.title)) continue;
    const slugs = chapter.docs.map((doc) => doc.slug);
    grouped.set(slugs[0], { label: chapter.label, slugs });
    for (const slug of slugs) groupedSlugs.add(slug);
  }

  if (grouped.size === 0) return tree;

  return {
    ...tree,
    children: tree.children.map((node) => {
      if (node.type !== 'folder') return node;
      const isBookFolder = node.children.some(
        (child) => child.type === 'page' && child.url.startsWith('/docs/book/'),
      );
      if (!isBookFolder) return node;

      const pages = new Map<string, Item>();
      for (const child of node.children) {
        if (child.type === 'page' && child.url.startsWith('/docs/book/')) {
          pages.set(child.url.slice('/docs/book/'.length), child);
        }
      }

      const children: Node[] = [];
      for (const child of node.children) {
        if (child.type !== 'page' || !child.url.startsWith('/docs/book/')) {
          children.push(child);
          continue;
        }
        const slug = child.url.slice('/docs/book/'.length);
        const group = grouped.get(slug);
        if (group) {
          const items = group.slugs
            .map((itemSlug) => pages.get(itemSlug))
            .filter((item): item is Item => Boolean(item));
          children.push({
            $id: `book-chapter-${slug}`,
            type: 'folder',
            name: group.label,
            collapsible: true,
            defaultOpen: false,
            children: items,
          });
        } else if (!groupedSlugs.has(slug)) {
          children.push(child);
        }
      }

      return { ...node, children };
    }),
  };
}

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
      tree={withBookGroups(source.pageTree)}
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
