import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { RootProvider } from 'fumadocs-ui/provider/next';
import ScrollManager from '@/components/ScrollManager';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Ember — The Ember programming language & Forge toolchain',
    template: '%s · Ember',
  },
  description:
    'Ember is a small statically typed programming language with mutable value semantics. Forge is the official CLI, build system, and package manager for Ember.',
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body>
        <RootProvider theme={{ enabled: false }}>
          <ScrollManager />
          {children}
        </RootProvider>
      </body>
    </html>
  );
}
