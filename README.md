# Ember Website

The official website and documentation for the **Ember** language and **Forge** toolchain. It is a Next.js App Router site with a landing page, install and uninstall instructions for both tools, full documentation search, and rendered docs for every guide in `EMBER/docs`, `FORGE/docs`, and the 30-page Ember Book.

- **Framework:** Next.js 16.5.3 (App Router), TypeScript, React 19.
- **Styling:** Tailwind CSS v4 plus Fumadocs UI 17.
- **Docs:** Fumadocs MDX 16 collections in `content/docs/` (Ember, Forge, and the Ember Book), searched through `/api/search`.
- **Syntax highlighting:** Shiki (`rust` for `ember`, plain text for `text`/`console`/`powershell`/`ebnf`).
- **Deployment:** Next.js standalone server in Docker, behind an Nginx reverse proxy, with an optional Certbot profile and Let's Encrypt TLS instructions.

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
├── lib/
│   ├── config.ts            NEXT_PUBLIC_REGISTRY_URL
│   ├── docs.ts              Book chapters, sections, link resolution
│   ├── downloads.js/.d.ts   Release version, archive URLs, platform detection
│   ├── highlight.ts         Shiki highlighting helper
│   ├── install-snippets.ts  Install/uninstall/source snippets
│   └── source.ts            Fumadocs defineDocs collection + loader (macro)
├── public/
│   ├── downloads/           Ember + Forge archives and SHA256SUMS
│   ├── examples/            Snapshot of EMBER/examples served as text/plain
│   ├── favicon.svg
│   └── robots.txt
├── scripts/
│   ├── build-downloads.mjs  Packages binaries + installers into public/downloads
│   ├── install.ps1
│   ├── install.sh
│   └── sync-docs.mjs        Copies docs/examples from ../EMBER and ../FORGE
├── nginx/
│   ├── default.conf         HTTP reverse proxy to the Next server (active config)
│   └── https.conf.example   HTTPS template for after certificate issuance
├── next.config.mjs          Redirects, example headers, Fumadocs MDX macro
├── source.config.ts         Fumadocs global MDX options
├── postcss.config.mjs
├── tsconfig.json
├── Dockerfile
├── docker-compose.yml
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
| `/examples/:file` | Ember examples served as UTF-8 plain text |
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

`content/docs/ember/`, `content/docs/forge/`, and `public/examples/` are snapshots of the source repos, so site builds do not need `EMBER/` or `FORGE/` checked out. `content/docs/book/` is hand-authored and preserved by the sync script. After changing docs in `EMBER/` or `FORGE/`, resync and rebuild:

```bash
npm run sync-docs
npm run build
```

`sync-docs` reads `../EMBER` and `../FORGE` relative to this folder, strips each doc's leading H1 and writes Fumadocs frontmatter (`title`, `description`), rewrites the Forge README placeholder link to the site home page, and copies `EMBER/examples` to `public/examples`. It does not touch `content/docs/book/`.

### Rebuilding download archives

The archives in `public/downloads/` are committed static assets, so the site build and the Docker image do not need the source repos or Docker to package them. To rebuild them after changing `emberc` or `forge`, first produce the Linux musl binaries and the Windows binaries:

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
| `NEXT_PUBLIC_REGISTRY_URL` | empty | Public URL of the separate Forge Registry frontend. When empty, Registry links are hidden in the navbar, footer, and home page. This is a build-time value: restart `npm run dev`, or rebuild the image with `docker compose up -d --build`, after changing it. |

For local development, set it in `.env.local`:

```bash
NEXT_PUBLIC_REGISTRY_URL=http://localhost
```

For Docker Compose, copy `.env.example` to `.env` and set `NEXT_PUBLIC_REGISTRY_URL` there. No domain is assumed by the site.

## Quick start (Docker Compose)

Requirements: Docker Engine with Compose v2.

```bash
cp .env.example .env           # optionally set NEXT_PUBLIC_REGISTRY_URL
docker compose up -d --build
curl -I http://localhost/
```

Open `http://localhost`. Only Nginx is exposed (ports 80 and 443); it proxies to the Next.js standalone server (`web:3000`). The Next server handles all routes, `/api/search`, and the static `/downloads/` and `/examples/` files; Nginx adds caching headers and forces `.emb` examples to UTF-8 plain text.

Useful commands:

```bash
docker compose logs -f web nginx
docker compose restart nginx
docker compose down            # keeps ./certbot
```

## Deploying to a VPS

1. **DNS:** create an `A` (and optionally `AAAA`) record for your domain, e.g. `ember.example.com`, pointing at the VPS public IP. Wait for it to resolve before requesting a certificate.
2. **Firewall:** allow inbound TCP `22` (SSH), `80`, and `443`.
3. **Install Docker Engine + Compose v2** on the VPS and copy this project to e.g. `/opt/ember-site`.
4. **Configure:** `cp .env.example .env` and set `NEXT_PUBLIC_REGISTRY_URL` if you want links to a deployed Forge Registry (for example `https://registry.example.com`).
5. **Start over HTTP first** so the ACME webroot challenge can be served:

   ```bash
   docker compose up -d --build
   curl -I http://ember.example.com/
   ```

6. **Issue the certificate** (Let's Encrypt, HTTP-01 webroot):

   ```bash
   docker compose --profile tls run --rm certbot certonly \
     --webroot -w /var/www/certbot \
     -d ember.example.com \
     --email admin@example.com \
     --agree-tos --no-eff-email
   ```

   Certificates are written to `./certbot/conf/live/ember.example.com/`.

7. **Enable HTTPS:** copy the template, replace every `ember.example.com` with your domain (server names and certificate paths), then reload Nginx:

   ```bash
   cp nginx/https.conf.example nginx/default.conf
   # edit nginx/default.conf: ember.example.com -> your domain
   docker compose restart nginx
   ```

   `nginx/https.conf.example` redirects HTTP to HTTPS except for `/.well-known/acme-challenge/`, enables TLS 1.2/1.3 and HTTP/2, and keeps the proxy, caching, and `.emb` plain-text handling.

8. **Renewal:** Let's Encrypt certificates are valid for 90 days. `certbot renew` only renews when due. Add a daily cron job (or systemd timer) on the host, for example:

   ```cron
   17 3 * * * cd /opt/ember-site && docker compose --profile tls run --rm certbot renew --webroot -w /var/www/certbot --quiet && docker compose exec -T nginx nginx -s reload
   ```

   Test renewal without changing anything:

   ```bash
   docker compose --profile tls run --rm certbot renew --dry-run
   ```

### Updating the deployment

```bash
git pull
docker compose up -d --build
```

`./certbot` stays on the host, so certificates survive rebuilds. Changing `NEXT_PUBLIC_REGISTRY_URL` also requires a rebuild, not just a restart.

## License

Apache-2.0. See [LICENSE](LICENSE).
