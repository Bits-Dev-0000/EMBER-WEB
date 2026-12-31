import type { Metadata } from 'next';
import { Suspense } from 'react';
import DocsHomeClient from '@/components/DocsHomeClient';

export const metadata: Metadata = {
  title: 'Documentation',
  description: 'Guides, references and specifications for the Ember language and the Forge toolchain.',
};

export default function DocsHomePage() {
  return (
    <Suspense fallback={null}>
      <DocsHomeClient />
    </Suspense>
  );
}
