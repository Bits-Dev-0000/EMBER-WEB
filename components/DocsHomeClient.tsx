'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ALL_DOCS, SECTIONS } from '@/lib/docs';

interface RawSearchItem {
  id: string;
  url: string;
  type: 'page' | 'heading' | 'text';
  content: string;
}

interface SearchResult {
  url: string;
  title: string;
  sectionLabel: string;
  snippet: string;
}

function formatResults(items: RawSearchItem[]): SearchResult[] {
  const map = new Map<string, SearchResult>();

  for (const item of items) {
    const baseUrl = item.url.split('#')[0];
    const meta = ALL_DOCS.find((doc) => `/docs/${doc.section}/${doc.slug}` === baseUrl);
    const existing = map.get(baseUrl);

    if (item.type === 'page') {
      map.set(baseUrl, {
        url: item.url,
        title: meta?.title ?? item.content,
        sectionLabel: meta?.sectionLabel ?? 'Documentation',
        snippet: meta?.summary ?? '',
      });
      continue;
    }

    if (!existing) {
      map.set(baseUrl, {
        url: item.url,
        title: meta?.title ?? item.content,
        sectionLabel: meta?.sectionLabel ?? 'Documentation',
        snippet: meta?.summary || item.content,
      });
      continue;
    }

    if (!existing.snippet) {
      existing.snippet = item.content;
    }
  }

  return [...map.values()];
}

function SearchIcon() {
  return (
    <svg
      className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500"
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M9 3.5a5.5 5.5 0 1 0 3.4 9.8l3.65 3.65a.75.75 0 1 0 1.06-1.06l-3.65-3.65A5.5 5.5 0 0 0 9 3.5ZM5 9a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export default function DocsHomeClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get('q') ?? '';
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    fetch(`/api/search?query=${encodeURIComponent(trimmed)}`)
      .then((response) => (response.ok ? response.json() : []))
      .then((items: RawSearchItem[]) => {
        if (!cancelled) setResults(formatResults(Array.isArray(items) ? items : []));
      })
      .catch(() => {
        if (!cancelled) setResults([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  function updateQuery(value: string) {
    const next = value ? `/docs?q=${encodeURIComponent(value)}` : '/docs';
    router.replace(next, { scroll: false });
  }

  const hasQuery = query.trim().length > 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember-400">Documentation</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Ember &amp; Forge documentation
        </h1>
        <p className="mt-4 text-base leading-relaxed text-zinc-400">
          Guides, references and specifications for the Ember language and the Forge toolchain. Search across every
          page, or pick a section below.
        </p>
      </div>

      <div className="relative mt-8 max-w-xl">
        <SearchIcon />
        <input
          type="search"
          value={query}
          onChange={(event) => updateQuery(event.target.value)}
          placeholder="Search docs — try “ownership”, “lockfile” or “forge run”"
          aria-label="Search documentation"
          className="w-full rounded-xl border border-zinc-700 bg-zinc-900/90 py-3.5 pl-11 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-ember-500 focus:ring-2 focus:ring-ember-500/25"
        />
      </div>

      {hasQuery ? (
        <section className="mt-10" aria-live="polite">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-white">
              {loading && results.length === 0
                ? `Searching for “${query.trim()}”…`
                : `${results.length} ${results.length === 1 ? 'result' : 'results'} for “${query.trim()}”`}
            </h2>
            <button
              type="button"
              onClick={() => updateQuery('')}
              className="text-sm font-medium text-ember-400 transition hover:text-ember-300"
            >
              Clear search
            </button>
          </div>

          {!loading && results.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-12 text-center">
              <p className="text-base font-medium text-zinc-200">No matching documentation.</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
                Try a shorter or more general term, such as “types”, “manifest” or “registry”.
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {results.map((result) => (
                <li key={result.url}>
                  <Link
                    href={result.url}
                    className="block rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5 transition hover:border-ember-500/50 hover:bg-zinc-900/70"
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ember-400">
                      {result.sectionLabel}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-white">{result.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-400">{result.snippet}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {SECTIONS.map((section) => (
            <section
              key={section.id}
              className={`rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-6 ${
                section.chapters ? 'lg:col-span-2' : ''
              }`}
            >
              <h2 className="text-xl font-bold tracking-tight text-white">{section.label}</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{section.description}</p>
              {section.chapters ? (
                <div className="mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-2">
                  {section.chapters.map((chapter) => {
                    const [only] = chapter.docs;
                    if (chapter.docs.length === 1) {
                      return (
                        <Link
                          key={chapter.label}
                          href={`/docs/${section.id}/${only.slug}`}
                          className="group block rounded-lg border border-transparent px-3 py-2 transition hover:border-zinc-800 hover:bg-zinc-900"
                        >
                          <span className="flex items-center justify-between gap-3 text-sm font-semibold text-zinc-100 group-hover:text-white">
                            {chapter.label}
                            <span
                              className="shrink-0 text-ember-400 transition group-hover:translate-x-0.5"
                              aria-hidden="true"
                            >
                              →
                            </span>
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-zinc-500">{only.summary}</span>
                        </Link>
                      );
                    }
                    return (
                      <div key={chapter.label}>
                        <p className="px-3 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400">
                          {chapter.label}
                        </p>
                        <ul className="mt-1 space-y-1">
                          {chapter.docs.map((doc) => (
                            <li key={doc.slug}>
                              <Link
                                href={`/docs/${section.id}/${doc.slug}`}
                                className="group block rounded-lg border border-transparent px-3 py-2 transition hover:border-zinc-800 hover:bg-zinc-900"
                              >
                                <span className="flex items-center justify-between gap-3 text-sm font-semibold text-zinc-100 group-hover:text-white">
                                  {doc.title}
                                  <span
                                    className="shrink-0 text-ember-400 transition group-hover:translate-x-0.5"
                                    aria-hidden="true"
                                  >
                                    →
                                  </span>
                                </span>
                                <span className="mt-1 block text-xs leading-5 text-zinc-500">{doc.summary}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <ul className="mt-6 space-y-2">
                  {section.docs.map((doc) => (
                    <li key={doc.slug}>
                      <Link
                        href={`/docs/${section.id}/${doc.slug}`}
                        className="group block rounded-lg border border-transparent px-3 py-3 transition hover:border-zinc-800 hover:bg-zinc-900"
                      >
                        <span className="flex items-center justify-between gap-3 text-sm font-semibold text-zinc-100 group-hover:text-white">
                          {doc.title}
                          <span
                            className="shrink-0 text-ember-400 transition group-hover:translate-x-0.5"
                            aria-hidden="true"
                          >
                            →
                          </span>
                        </span>
                        <span className="mt-1 block text-xs leading-5 text-zinc-500">{doc.summary}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
