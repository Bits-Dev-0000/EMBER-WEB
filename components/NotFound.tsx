import Link from 'next/link';

export default function NotFound({
  title = 'Page not found',
  message = 'The page you are looking for does not exist or has moved.',
}: {
  title?: string;
  message?: string;
}) {
  return (
    <section className="mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center sm:px-6 sm:py-32">
      <p className="font-mono text-sm font-semibold uppercase tracking-[0.2em] text-ember-400">404</p>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{title}</h1>
      <p className="mt-4 max-w-md text-base leading-relaxed text-zinc-400">{message}</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-ember-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-ember-400"
        >
          Back to home
        </Link>
        <Link
          href="/docs"
          className="rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-zinc-600 hover:bg-zinc-800"
        >
          Browse docs
        </Link>
      </div>
    </section>
  );
}
