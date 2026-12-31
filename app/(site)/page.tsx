import Link from 'next/link';
import InlineCode from '@/components/InlineCode';
import { MarkdownCode } from '@/components/MarkdownCode';
import PlatformDownloadButton from '@/components/PlatformDownloadButton';
import { SECTIONS } from '@/lib/docs';
import { RELEASE_VERSION } from '@/lib/downloads';
import { REGISTRY_URL } from '@/lib/config';

const SAMPLE = `// hello.emb
fn greet(name: String) -> String {
    return "Hello, " + name
}

fn main() {
    let user = "Developer"
    print(greet(user))
}`;

const FORGE_SAMPLE = `$ forge new hello-ember
$ cd hello-ember
$ forge run
Hello from hello-ember!`;

const FEATURES = [
  {
    title: 'Static types, inferred locals',
    body: 'Int, Float, Bool, String, Unit, arrays, structs and enums are checked before your program runs. Parameter and return types are written down; locals are inferred.',
    icon: <path d="M4 6h16M4 12h10M4 18h7" />,
  },
  {
    title: 'Mutable value semantics',
    body: 'Values behave like independent copies. Strings, arrays, structs, enums and tasks are not Copy, so consuming one moves it and reusing it is a compile-time error.',
    icon: <path d="M8 4h10v6H8zM4 14h10v6H4zM14 10v4" />,
  },
  {
    title: 'Generics, traits, operators',
    body: 'Generic functions and composites are monomorphized. Traits drive operator overloading and equality, and composite fields can mix Copy and non-Copy types.',
    icon: <path d="M10 4 6 20M18 4l-4 16M4 9h16M3 15h16" />,
  },
  {
    title: 'Pattern matching and closures',
    body: 'Match expressions, closures that capture by value, and a compact expression grammar cover everyday control flow without a large language surface.',
    icon: <path d="M5 5h6v6H5zM13 13h6v6h-6zM11 8h4a2 2 0 0 1 2 2v3" />,
  },
  {
    title: 'Real concurrency',
    body: 'spawn and await run tasks on OS threads. Typed channels move values between tasks, and thread-safety is enforced by the ownership checker.',
    icon: <path d="M6 12a3 3 0 1 0 0-.01M18 6a3 3 0 1 0 0-.01M18 18a3 3 0 1 0 0-.01M8.7 10.7l6.6-3.4M8.7 13.3l6.6 3.4" />,
  },
  {
    title: 'Native output, lean runtime',
    body: 'emberc lowers checked Ember to Rust and compiles a standalone executable with rustc. No GC, no external crates, and a small runtime embedded in each binary.',
    icon: <path d="M8 6 2 12l6 6M16 6l6 6-6 6M14 4l-4 16" />,
  },
];

function FeatureIcon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export default function Home() {
  return (
    <div>
      <section className="relative overflow-hidden border-b border-zinc-900">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(55% 55% at 25% 0%, rgba(255,107,26,0.20) 0%, rgba(255,107,26,0.05) 45%, transparent 100%)',
          }}
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-16 sm:px-6 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pb-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-ember-500/30 bg-ember-500/10 px-3 py-1 text-xs font-medium text-ember-300">
              <span className="h-1.5 w-1.5 rounded-full bg-ember-400" />
              Ember 0.1.0 · Forge 0.1.0 · Apache-2.0
            </span>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              A small language with <span className="text-ember-gradient">big guarantees</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              Ember is a statically typed programming language with mutable value semantics. It checks types, moves
              and thread-safety before running, then compiles to a native executable through a Rust backend.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <PlatformDownloadButton />
              <Link
                href="/docs/ember/overview"
                className="rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-zinc-600 hover:bg-zinc-800"
              >
                Read the docs
              </Link>
              <Link
                href="/install"
                className="px-2 py-2.5 text-sm font-medium text-zinc-400 underline decoration-zinc-700 underline-offset-4 transition hover:text-zinc-200"
              >
                Install guide
              </Link>
            </div>

            <p className="mt-6 text-xs leading-5 text-zinc-500">
              Direct downloads for Windows x64 and Linux x64 (v{RELEASE_VERSION}). Requires Rust 1.85+ (
              <InlineCode>rustc</InlineCode>) at run time; Cargo is not needed. macOS builds from source.
            </p>
          </div>

          <div className="min-w-0">
            <div className="ember-glow rounded-2xl border border-zinc-800 bg-zinc-900/40 p-2 sm:p-3">
              <div className="docs-prose">
                <MarkdownCode language="ember" code={SAMPLE} />
              </div>
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950/80 px-4 py-3 font-mono text-xs text-zinc-400">
                <span className="text-ember-400">$</span>
                <span className="break-all text-zinc-300">emberc run hello.emb</span>
                <span className="text-zinc-600" aria-hidden="true">
                  →
                </span>
                <span className="text-emerald-300">Hello, Developer</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember-400">The language</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Rust-flavoured syntax, checked before it runs
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
            A compact surface, a real type checker, and an ownership pass that catches use-after-move and unsound
            sharing at compile time.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-ember-500/10 text-ember-400">
                <FeatureIcon>{feature.icon}</FeatureIcon>
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{feature.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-zinc-900 bg-zinc-900/20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember-400">Forge toolchain</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              One command for projects, builds and packages
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-zinc-400 sm:text-base">
              Forge is the official CLI for Ember. It creates projects from a manifest, drives <InlineCode>emberc</InlineCode>{' '}
              for checks, builds and runs, and manages dependencies against a package registry with lockfiles and
              SHA-256 checksums. When the compiler is not on <InlineCode>PATH</InlineCode>, Forge looks in the{' '}
              <InlineCode>EMBERC</InlineCode> environment variable, next to itself, and in sibling{' '}
              <InlineCode>EMBER/target</InlineCode> checkouts.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/docs/forge/overview"
                className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
              >
                Forge overview
              </Link>
              <Link
                href="/docs/forge/cli"
                className="rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-zinc-600 hover:bg-zinc-800"
              >
                CLI reference
              </Link>
            </div>
          </div>

          <div className="min-w-0">
            <div className="docs-prose">
              <MarkdownCode language="console" code={FORGE_SAMPLE} />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember-400">Documentation</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Every guide, reference and specification
            </h2>
          </div>
          <Link href="/docs" className="shrink-0 text-sm font-medium text-ember-400 transition hover:text-ember-300">
            All docs &amp; search →
          </Link>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          {SECTIONS.map((section) => (
            <div key={section.id} className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold text-white">{section.label}</h3>
                <Link
                  href={`/docs/${section.id}/${section.docs[0].slug}`}
                  className="shrink-0 text-sm font-medium text-ember-400 transition hover:text-ember-300"
                >
                  Start reading →
                </Link>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{section.description}</p>
              <ul className="mt-5 divide-y divide-zinc-800/70 border-t border-zinc-800/70">
                {section.docs.map((doc) => (
                  <li key={doc.slug}>
                    <Link
                      href={`/docs/${section.id}/${doc.slug}`}
                      className="group block py-2.5 text-sm text-zinc-300 transition hover:text-white"
                    >
                      <span className="font-medium">{doc.title}</span>
                      <span className="mt-0.5 block text-xs leading-5 text-zinc-500 group-hover:text-zinc-400">
                        {doc.summary}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-zinc-900 bg-zinc-900/20">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-white">Get Ember and Forge running</h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              Download Ember and Forge directly for Windows x64 or Linux x64, or build both from source on macOS. The
              install guide also covers updating <InlineCode>PATH</InlineCode>, verifying the toolchain, and cleanly
              uninstalling the binaries, <InlineCode>PATH</InlineCode> entry and Forge global directory.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <PlatformDownloadButton />
            <Link
              href="/install#uninstall"
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-zinc-600 hover:bg-zinc-800"
            >
              Uninstall
            </Link>
          </div>
        </div>
      </section>

      {REGISTRY_URL && (
        <section className="border-t border-zinc-900">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-12 sm:px-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-lg font-semibold text-white">Forge Registry</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Discover packages or publish your own Ember libraries to the registry.
              </p>
            </div>
            <a
              href={REGISTRY_URL}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              Open the registry <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>
      )}
    </div>
  );
}
