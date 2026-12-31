# Ember Website

The official website and documentation for the **Ember** language and **Forge** toolchain. It is a Next.js App Router site with a landing page, install and uninstall instructions for both tools, full documentation search, and rendered docs for every guide in `EMBER/docs`, `FORGE/docs`, and the 30-page Ember Book.

- **Framework:** Next.js 16.5.3 (App Router), TypeScript, React 19.
- **Styling:** Tailwind CSS v4 plus Fumadocs UI 17.
- **Docs:** Fumadocs MDX 16 collections in `content/docs/` (Ember, Forge, and the Ember Book), searched through `/api/search`.
- **Syntax highlighting:** Shiki (`rust` for `ember`, plain text for `text`/`console`/`powershell`/`ebnf`).

## Project layout

```text
ember-site/
├── app/
│   ├── (site)/              Landing page and /install (Navbar + Footer layout)
│   ├── api/search/route.ts  Fumadocs search API
│   ├── docs/                Fumadocs DocsLayout, /docs search home, /docs/[...slug]
│   ├── globals.css          Tailwind 4, Ember theme, Fumadocs UI styles
│   ├── layout.tsx           Root layout with RootProvider
│   └── not-found.tsx
├── components/              Navbar, Footer, CodeBlock, MarkdownCode, MDX mapping, pages UI
├── content/docs/
│   ├── book/                30-page Ember Book (authored pages + meta.json)
│   ├── ember/               Synced Ember docs (8 pages) + meta.json
│   ├── forge/               Synced Forge docs (7 pages) + meta.json
│   └── meta.json
├── content/examples/        Snapshot of EMBER/examples shown in the in-site viewer
├── lib/
│   ├── config.ts            NEXT_PUBLIC_REGISTRY_URL
│   ├── docs.ts              Book chapters, sections, link resolution
│   ├── downloads.js/.d.ts   Release version, archive URLs, platform detection
│   ├── highlight.ts         Shiki highlighting helper
│   ├── install-snippets.ts  Install/uninstall/source snippets
│   └── source.ts            Fumadocs defineDocs collection + loader (macro)
├── public/
│   ├── downloads/           Ember + Forge archives and SHA256SUMS
│   ├── favicon.svg
│   └── robots.txt
├── scripts/
│   ├── build-downloads.mjs  Packages binaries + installers into public/downloads
│   ├── install.ps1
│   ├── install.sh
│   └── sync-docs.mjs        Copies docs/examples from ../EMBER and ../FORGE
├── next.config.mjs          Redirects, example headers, Fumadocs MDX macro
├── source.config.ts         Fumadocs global MDX options
├── postcss.config.mjs
├── tsconfig.json
├── .env.example
└── LICENSE                  Apache-2.0
```

## Routes

| Path | Page |
|---|---|
| `/` | Landing page with direct downloads, language highlights, quick start, and docs links |
| `/install` | Direct downloads for Windows x64 and Linux x64, macOS/source fallback, verify, quick start, and uninstall |
| `/install#source-build` | Build Ember and Forge from source with Cargo |
| `/docs` | Documentation home and search (`/docs?q=...`) backed by `/api/search` |
| `/docs/ember` | Redirects to `/docs/ember/overview` |
| `/docs/forge` | Redirects to `/docs/forge/overview` |
| `/docs/book` | Redirects to `/docs/book/foreword` |
| `/docs/ember/:slug` | Ember overview, language, syntax, type system, memory model, concurrency, compiler, examples |
| `/docs/forge/:slug` | Forge overview, CLI, package manager, manifest, lockfile, registry, architecture |
| `/docs/book/:slug` | All 30 Ember Book chapters and appendices |
| `/downloads/:file` | Release archives and `SHA256SUMS` served as static files |
| `/examples/:path` | In-site example viewer with syntax highlighting and a file list |
| `/raw/examples/:path` | Raw example file served as UTF-8 plain text |
| `/api/search?query=...` | Fumadocs search API |

Legacy doc paths such as `/docs/LANGUAGE.md` redirect to their new pages in `next.config.mjs`.

## Local development

Requirements: Node.js `^20.19` or `>=22.12`.

```bash
npm install
npm run dev            # http://localhost:5174
npm run build          # production build in .next/
npm run start          # http://localhost:4174 (after build)
npm run typecheck      # tsc --noEmit
```

### Updating the documentation

`content/docs/ember/`, `content/docs/forge/`, and `content/examples/` are snapshots of the source repos, so site builds do not need `EMBER/` or `FORGE/` checked out. `content/docs/book/` is hand-authored and preserved by the sync script. After changing docs in `EMBER/` or `FORGE/`, resync and rebuild:

```bash
npm run sync-docs
npm run build
```

`sync-docs` reads `../EMBER` and `../FORGE` relative to this folder, strips each doc's leading H1 and writes Fumadocs frontmatter (`title`, `description`), rewrites the Forge README placeholder link to the site home page, and copies `EMBER/examples` to `content/examples`. It does not touch `content/docs/book/`.

### Rebuilding download archives

The archives in `public/downloads/` are committed static assets. To rebuild them after changing `emberc` or `forge`, first produce the Linux musl binaries and the Windows binaries:

```bash
# Windows binaries (run on Windows with the Rust GNU toolchain)
cargo build --release --manifest-path ../EMBER/Cargo.toml -p ember-compiler
cargo build --release --manifest-path ../FORGE/Cargo.toml

# Linux musl binaries via Docker
docker run --rm -v "$PWD/../EMBER:/src" -v "$PWD/build/linux:/out" -w /src \
  -e CARGO_TARGET_DIR=/out rust:1.85-alpine cargo build --release --locked -p ember-compiler
docker run --rm -v "$PWD/../FORGE:/src" -v "$PWD/build/forge-linux:/out" -w /src \
  -e CARGO_TARGET_DIR=/out rust:1.85-alpine \
  sh -c "apk add --no-cache musl-dev >/dev/null && cargo build --release --locked"

# Package archives + SHA256SUMS into public/downloads/
npm run build-downloads
```

`build-downloads` reads the Windows binaries from `../EMBER/target/release/emberc.exe` and `../FORGE/target/release/forge.exe`, and the Linux binaries from `build/linux/release/emberc` and `build/forge-linux/release/forge` (override with `WIN_EMBERC`, `WIN_FORGE`, `LINUX_EMBERC`, `LINUX_FORGE`). The Linux tarball is packaged inside `alpine:3.20` so `emberc`, `forge` and `install.sh` keep mode `755`. Version and archive names live in `lib/downloads.js`; bump `RELEASE_VERSION` there before packaging a new release. There is no prebuilt macOS archive.

## Configuration

| Variable | Default | Notes |
|---|---|---|
| `NEXT_PUBLIC_REGISTRY_URL` | empty | Public URL of the separate Forge Registry frontend. When empty, Registry links are hidden in the navbar, footer, and home page. This is a build-time value: restart `npm run dev`, or rebuild after changing it. |

For local development, set it in `.env.local`:

```bash
NEXT_PUBLIC_REGISTRY_URL=http://localhost
```

No domain is assumed by the site.

## License

Apache-2.0. See [LICENSE](LICENSE).
