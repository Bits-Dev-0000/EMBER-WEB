import type { ReactNode } from 'react';

export default function InlineCode({ children }: { children: ReactNode }) {
  return (
    <code className="rounded-md border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[0.85em] text-ember-300">
      {children}
    </code>
  );
}
