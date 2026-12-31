import type { Metadata } from 'next';
import InstallClient from '@/components/InstallClient';
import { highlightCode } from '@/lib/highlight';
import { rawSnippets, type SnippetBlocks, type SnippetKey } from '@/lib/install-snippets';

export const metadata: Metadata = {
  title: 'Install & uninstall',
  description: 'Download Ember and Forge directly for Windows x64 and Linux x64, install, verify, and uninstall them.',
};

export default async function InstallPage() {
  const raw = rawSnippets();
  const keys = Object.keys(raw) as SnippetKey[];
  const entries = await Promise.all(
    keys.map(async (key) => {
      const { code, language } = raw[key];
      return [key, { code, language, html: await highlightCode(code, language) }] as const;
    }),
  );
  const snippets = Object.fromEntries(entries) as SnippetBlocks;
  return <InstallClient snippets={snippets} />;
}
