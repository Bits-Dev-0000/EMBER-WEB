import type { Metadata } from 'next';
import Link from 'next/link';
import { readdir } from 'node:fs/promises';
import path from 'node:path';

export const metadata: Metadata = {
  title: 'Examples',
  description: 'Runnable Ember example programs with source code.',
};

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

export default async function ExamplesIndexPage() {
  const files = await listExampleFiles();

  const rootFiles = files.filter((file) => !file.includes('/'));
  const groups = new Map<string, string[]>();
  for (const file of files) {
    if (!file.includes('/')) continue;
    const folder = file.split('/')[0];
    const list = groups.get(folder) ?? [];
    list.push(file);
    groups.set(folder, list);
  }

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
      </nav>

      <header className="mt-4 border-b border-zinc-800/70 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember-400">Learn by example</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Ember examples</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
              Small, runnable Ember programs. Pick an example to read its source in the viewer, or use the raw link to
              copy it into a file. Every example can be run with <code className="text-zinc-300">emberc run main.emb</code>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {rootFiles.map((file) => (
              <Link
                key={file}
                href={`/examples/${file}`}
                className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-semibold text-zinc-100 transition hover:border-zinc-600 hover:bg-zinc-800"
              >
                {file}
              </Link>
            ))}
            <Link
              href="/docs/ember/examples"
              className="rounded-xl bg-ember-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-ember-400"
            >
              Examples guide
            </Link>
          </div>
        </div>
      </header>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[...groups.entries()].map(([folder, groupFiles]) => (
          <li key={folder}>
            <div className="ember-glow flex h-full flex-col rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
              <h2 className="font-mono text-lg font-bold tracking-tight text-white">{folder}</h2>
              <ul className="mt-3 space-y-1.5">
                {groupFiles.map((file) => (
                  <li key={file}>
                    <Link
                      href={`/examples/${file}`}
                      className="group flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 font-mono text-sm text-zinc-400 transition-colors hover:bg-zinc-800/60 hover:text-white"
                    >
                      <span className="break-all">{file}</span>
                      <span aria-hidden="true" className="text-zinc-600 transition-colors group-hover:text-ember-400">
                        →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
