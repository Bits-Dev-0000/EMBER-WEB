import { createMDX } from 'fumadocs-mdx/next';

const DOC_REDIRECTS = [
  ['/docs/LANGUAGE.md', '/docs/ember/language'],
  ['/docs/SYNTAX.md', '/docs/ember/syntax'],
  ['/docs/TYPE_SYSTEM.md', '/docs/ember/type-system'],
  ['/docs/MEMORY_MODEL.md', '/docs/ember/memory-model'],
  ['/docs/CONCURRENCY.md', '/docs/ember/concurrency'],
  ['/docs/COMPILER.md', '/docs/ember/compiler'],
  ['/docs/PACKAGE_MANAGER.md', '/docs/forge/package-manager'],
  ['/docs/MANIFEST.md', '/docs/forge/manifest'],
  ['/docs/LOCKFILE.md', '/docs/forge/lockfile'],
  ['/docs/REGISTRY.md', '/docs/forge/registry'],
  ['/docs/ARCHITECTURE.md', '/docs/forge/architecture'],
  ['/docs/CLI.md', '/docs/forge/cli'],
  ['/docs/README.md', '/docs/ember/overview'],
  ['/docs/ember/README', '/docs/ember/overview'],
  ['/docs/forge/README', '/docs/forge/overview'],
  ['/docs/book/README', '/docs/book/foreword'],
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  async redirects() {
    return [
      { source: '/docs/LANGUAGE', destination: '/docs/ember/language', permanent: true },
      { source: '/docs/SYNTAX', destination: '/docs/ember/syntax', permanent: true },
      { source: '/docs/TYPE_SYSTEM', destination: '/docs/ember/type-system', permanent: true },
      { source: '/docs/MEMORY_MODEL', destination: '/docs/ember/memory-model', permanent: true },
      { source: '/docs/CONCURRENCY', destination: '/docs/ember/concurrency', permanent: true },
      { source: '/docs/COMPILER', destination: '/docs/ember/compiler', permanent: true },
      { source: '/docs/examples/README', destination: '/docs/ember/examples', permanent: true },
      ...DOC_REDIRECTS.map(([source, destination]) => ({ source, destination, permanent: true })),
      { source: '/docs/ember', destination: '/docs/ember/overview', permanent: false },
      { source: '/docs/forge', destination: '/docs/forge/overview', permanent: false },
      { source: '/docs/book', destination: '/docs/book/foreword', permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: '/examples/:path*',
        headers: [{ key: 'Content-Type', value: 'text/plain; charset=utf-8' }],
      },
      {
        source: '/downloads/:path*',
        headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }],
      },
    ];
  },
};

const withMDX = createMDX({
  macro: { include: ['lib/source.ts'] },
});

export default withMDX(nextConfig);
