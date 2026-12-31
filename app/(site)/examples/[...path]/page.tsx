import type { Metadata } from 'next';
import Link from 'next/link';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import CodeBlock from '@/components/CodeBlock';
import NotFound from '@/components/NotFound';
import { highlightCode } from '@/lib/highlight';

const EXAMPLES_ROOT = path.join(process.cwd(), 'content', 'examples');

async function listExampleFiles(dir = EXAMPLES_ROOT, prefix = ''): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.isDirectory()) {
      files.push(...(await listExampleFiles(path.join(dir, entry.name), `${prefix}${entry.name}/`)));
    } else if (entry.isFile()) {
      files.push(`${prefix}${entry.name}`);
    }
  }
  return files.sort();
}

function isSafePath(segments: string[]) {
  return (
    segments.length > 0 &&
    segments.every((segment) => segment && segment !== '.' && segment !== '..' && !segment.includes('\\') && !segment.includes('/'))
  );
}

export async function generateStaticParams() {
  const files = await listExampleFiles();
  return files.map((file) => ({ path: file.split('/') }));
}

export async function generateMetadata({ params }: { params: Promise<{ path: string[] }> }): Promise<Metadata> {
  const { path: segments } = await params;
  return { title: segments.join('/') };
}

export default async function ExamplePage({ params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const files = await listExampleFiles();
  const relativePath = segments.join('/');

  if (!isSafePath(segments) || !files.includes(relativePath)) {
    return (
      <NotFound
        title="Example not found"
        message="That example file does not exist. Browse the examples index to find what you need."
      />
    );
  }

  const code = await readFile(path.join(EXAMPLES_ROOT, ...segments), 'utf8');
  const isMarkdown = relativePath.toLowerCase().endsWith('.md');
  const language = isMarkdown ? 'markdown' : 'ember';
  const html = await highlightCode(code, language);
  const lineCount = code.replace(/\n$/, '').split('\n').length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <nav aria-label="Breadcrumb" className="text-xs text-zinc-500">
        <Link href="/docs" className="transition-colors hover:text-zinc-300">
          Docs
        </Link>
        <span className="mx-2 text-zinc-700" aria-hidden="true">
          /
        </span>
        <Link href="/docs/ember/examples" className="transition-colors hover:text-zinc-300">
          Examples
        </Link>
        <span className="mx-2 text-zinc-700" aria-hidden="true">
          /
        </span>
        <span className="text-zinc-400">{relativePath}</span>
      </nav>

      <header className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-zinc-800/70 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember-400">Example file</p>
          <h1 className="mt-2 break-all font-mono text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {relativePath}
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            {lineCount} {lineCount === 1 ? 'line' : 'lines'} · {isMarkdown ? 'Markdown' : 'Ember source'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={`/raw/examples/${relativePath}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-semibold text-zinc-100 transition hover:border-zinc-600 hover:bg-zinc-800"
          >
            Raw text <span aria-hidden="true">↗</span>
          </a>
          <Link
            href="/docs/ember/examples"
            className="rounded-xl bg-ember-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-ember-400"
          >
            All examples
          </Link>
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-8 pr-2">
            <p className="px-3 text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Example files</p>
            <ul className="mt-2 space-y-0.5">
              {files.map((file) => {
                const active = file === relativePath;
                return (
                  <li key={file}>
                    <Link
                      href={`/examples/${file}`}
                      className={`block rounded-lg px-3 py-1.5 font-mono text-[13px] transition-colors ${
                        active
                          ? 'bg-ember-500/10 font-medium text-ember-300'
                          : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                      }`}
                    >
                      {file}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Link
              href="/docs/ember/examples"
              className="mt-4 block rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-300 transition-colors hover:text-white"
            >
              ← Examples index
            </Link>
          </div>
        </aside>

        <article className="min-w-0">
          <div className="ember-glow rounded-2xl border border-zinc-800 bg-zinc-900/40 p-2 sm:p-3">
            <CodeBlock language={language} code={code} html={html} />
          </div>
          <details className="mt-6 rounded-xl border border-zinc-800 bg-zinc-900/40 lg:hidden">
            <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold text-zinc-200">
              All example files
            </summary>
            <ul className="border-t border-zinc-800 px-2 py-3">
              {files.map((file) => (
                <li key={file}>
                  <Link
                    href={`/examples/${file}`}
                    className={`block rounded-lg px-3 py-1.5 font-mono text-[13px] ${
                      file === relativePath ? 'bg-ember-500/10 text-ember-300' : 'text-zinc-400'
                    }`}
                  >
                    {file}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </article>
      </div>
    </div>
  );
}
