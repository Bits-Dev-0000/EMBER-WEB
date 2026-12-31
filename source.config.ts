import { defineConfig } from 'fumadocs-mdx/config';

// Code blocks are highlighted by lib/highlight.ts in the CodeBlock component,
// so Fumadocs' own rehype-code step is turned off.
export default defineConfig({
  mdxOptions: {
    rehypeCodeOptions: false,
  },
});
