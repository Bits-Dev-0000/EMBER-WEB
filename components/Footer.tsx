import Link from 'next/link';
import FlameLogo from './FlameLogo';
import { REGISTRY_URL } from '@/lib/config';

export default function Footer() {
  return (
    <footer className="border-t border-zinc-800/80 bg-zinc-950">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <div className="flex items-center gap-2">
            <FlameLogo className="h-5 w-5" />
            <span className="text-sm font-semibold text-zinc-200">Ember &amp; Forge</span>
          </div>
          <p className="mt-3 text-sm leading-6 text-zinc-500">
            A small statically typed language with mutable value semantics, and the toolchain that builds and packages it.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm sm:grid-cols-3">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-600">Ember</p>
            <Link href="/docs/ember/overview" className="block text-zinc-400 transition-colors hover:text-zinc-200">
              Overview
            </Link>
            <Link href="/docs/ember/language" className="block text-zinc-400 transition-colors hover:text-zinc-200">
              Language guide
            </Link>
            <Link href="/docs/ember/examples" className="block text-zinc-400 transition-colors hover:text-zinc-200">
              Examples
            </Link>
            <Link href="/install" className="block text-zinc-400 transition-colors hover:text-zinc-200">
              Install / uninstall
            </Link>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-600">Forge</p>
            <Link href="/docs/forge/overview" className="block text-zinc-400 transition-colors hover:text-zinc-200">
              Overview
            </Link>
            <Link href="/docs/forge/cli" className="block text-zinc-400 transition-colors hover:text-zinc-200">
              CLI reference
            </Link>
            <Link href="/docs/forge/registry" className="block text-zinc-400 transition-colors hover:text-zinc-200">
              Package registry
            </Link>
            {REGISTRY_URL && (
              <a
                href={REGISTRY_URL}
                target="_blank"
                rel="noreferrer"
                className="block text-zinc-400 transition-colors hover:text-zinc-200"
              >
                Forge Registry <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-600">Legal</p>
            <a
              href="https://www.apache.org/licenses/LICENSE-2.0"
              target="_blank"
              rel="noreferrer"
              className="block text-zinc-400 transition-colors hover:text-zinc-200"
            >
              Apache-2.0 License
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-900">
        <div className="mx-auto max-w-6xl px-4 py-5 text-xs text-zinc-600 sm:px-6">
          © {new Date().getFullYear()} Ember and Forge contributors. Open source under Apache-2.0.
        </div>
      </div>
    </footer>
  );
}
