'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import CodeBlock from '@/components/CodeBlock';
import InlineCode from '@/components/InlineCode';
import { CHECKSUMS_URL, DOWNLOADS, RELEASE_VERSION, detectPlatform, type Platform } from '@/lib/downloads';
import type { SnippetBlocks, SnippetKey } from '@/lib/install-snippets';

const INLINE_LINK =
  'font-medium text-ember-400 underline decoration-ember-500/40 underline-offset-4 hover:text-ember-300';

const PAGE_LINKS: [string, string][] = [
  ['one-command', 'One command (fastest)'],
  ['prerequisites', 'Before you start'],
  ['install', 'Manual download'],
  ['verify', 'Verify'],
  ['quick-start', 'Quick start'],
  ['uninstall', 'Uninstall'],
  ['troubleshooting', 'Troubleshooting'],
  ['source-build', 'Build from source'],
];

const PLATFORM_TABS: [Platform, string][] = [
  ['windows', 'Windows x64'],
  ['macos', 'macOS'],
  ['linux', 'Linux x64'],
];

function PageSection({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-zinc-800/70 pt-10">
      {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember-400">{eyebrow}</p>}
      <h2 className={`${eyebrow ? 'mt-2' : ''} text-2xl font-bold tracking-tight text-white`}>{title}</h2>
      <div className="mt-4 space-y-4 text-[15px] leading-7 text-zinc-300">{children}</div>
    </section>
  );
}

function Step({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return (
    <div className="border-l-2 border-zinc-800 pl-5">
      <h3 className="text-base font-semibold text-white">
        <span className="mr-2 font-mono text-ember-400">{number}.</span>
        {title}
      </h3>
      <div className="mt-2 space-y-2 text-[15px] leading-7 text-zinc-300">{children}</div>
    </div>
  );
}

function Snippet({ snippets, id }: { snippets: SnippetBlocks; id: SnippetKey }) {
  const block = snippets[id];
  return <CodeBlock language={block.language} code={block.code} html={block.html} />;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function plainHtml(code: string) {
  return `<pre class="shiki-plain"><code>${escapeHtml(code)}</code></pre>`;
}

function buildOneCommand(origin: string, platform: Platform): string | null {
  if (platform === 'windows') {
    return `$d = Join-Path $env:TEMP 'ember-install'; Remove-Item $d -Recurse -Force -ErrorAction SilentlyContinue; New-Item -ItemType Directory -Path $d | Out-Null; Invoke-WebRequest '${origin}/downloads/${DOWNLOADS.windows.archive}' -OutFile "$d\\ember.zip"; Expand-Archive "$d\\ember.zip" $d -Force; powershell -ExecutionPolicy Bypass -File "$d\\install.ps1"; Remove-Item $d -Recurse -Force`;
  }
  if (platform === 'linux') {
    return `d=$(mktemp -d) && curl -fsSL '${origin}/downloads/${DOWNLOADS.linux.archive}' -o "$d/ember.tar.gz" && tar -xzf "$d/ember.tar.gz" -C "$d" && (cd "$d" && sh ./install.sh) && rm -rf "$d"`;
  }
  return null;
}

export default function InstallClient({ snippets }: { snippets: SnippetBlocks }) {
  const [platform, setPlatform] = useState<Platform>('linux');
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setPlatform(detectPlatform());
    setOrigin(window.location.origin);
  }, []);

  const oneCommand = origin ? buildOneCommand(origin, platform) : null;

  const isWindows = platform === 'windows';
  const isMac = platform === 'macos';
  const download = isMac ? null : DOWNLOADS[platform];
  const unixKey = isWindows ? 'windows' : 'unix';
  const platformLabel = PLATFORM_TABS.find(([id]) => id === platform)?.[1] ?? '';

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember-400">Install &amp; uninstall</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Install Ember and Forge
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-zinc-400">
          This page installs two tools: <InlineCode>emberc</InlineCode> (the Ember compiler) and{' '}
          <InlineCode>forge</InlineCode> (the Forge CLI). Pick <strong className="font-semibold text-zinc-200">Option A</strong>{' '}
          to run one command, or <strong className="font-semibold text-zinc-200">Option B</strong> to download the
          archive and run the installer yourself. Both options use the same installer and need no administrator
          rights. macOS builds from source. You need Rust 1.85+ (<InlineCode>rustc</InlineCode>) at run time; Cargo
          is only needed to build from source.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <span id="platform-label" className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Your platform
          </span>
          <div
            role="group"
            aria-labelledby="platform-label"
            className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900/60 p-1"
          >
            {PLATFORM_TABS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={platform === id}
                onClick={() => setPlatform(id)}
                className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
                  platform === id
                    ? 'bg-ember-500 text-zinc-950'
                    : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-ember-500/30 bg-ember-500/[0.06] p-5 sm:p-6">
          {download ? (
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember-400">
                  Direct download · v{RELEASE_VERSION}
                </p>
                <h2 className="mt-1.5 text-xl font-bold tracking-tight text-white">
                  Ember + Forge for {download.label}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
                  <InlineCode>{download.archive}</InlineCode> contains <InlineCode>emberc</InlineCode>,{' '}
                  <InlineCode>forge</InlineCode>, the <InlineCode>{isWindows ? 'install.ps1' : 'install.sh'}</InlineCode>{' '}
                  installer, and a short README. No admin rights, no Cargo.
                </p>
              </div>
              <a
                href={download.url}
                download
                className="shrink-0 rounded-xl bg-ember-500 px-5 py-2.5 text-center text-sm font-semibold text-zinc-950 transition hover:bg-ember-400"
              >
                Download {isWindows ? '.zip' : '.tar.gz'} ↓
              </a>
            </div>
          ) : (
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ember-400">macOS</p>
                <h2 className="mt-1.5 text-xl font-bold tracking-tight text-white">No prebuilt macOS archive yet</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
                  Prebuilt archives are published for Windows x64 and Linux x64 only. On macOS,{' '}
                  <a href="#source-build" className={INLINE_LINK}>
                    build both tools from source
                  </a>{' '}
                  with Rust 1.85+ and the Xcode Command Line Tools. The source build installs to the same locations
                  and uses the same uninstall commands.
                </p>
              </div>
              <a
                href="#source-build"
                className="shrink-0 rounded-xl bg-ember-500 px-5 py-2.5 text-center text-sm font-semibold text-zinc-950 transition hover:bg-ember-400"
              >
                Build from source ↓
              </a>
            </div>
          )}

          <p className="mt-4 border-t border-zinc-800/80 pt-3 text-xs leading-5 text-zinc-500">
            {download ? (
              <>
                Build it yourself instead?{' '}
                <a href="#source-build" className={INLINE_LINK}>
                  Build from source
                </a>
                .{' '}
              </>
            ) : null}
            Checksums:{' '}
            <a href={CHECKSUMS_URL} className={INLINE_LINK}>
              SHA256SUMS
            </a>
            .
          </p>
        </div>

        <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-2">
          {PAGE_LINKS.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className="rounded-full border border-zinc-800 bg-zinc-900/60 px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-ember-500/50 hover:text-white"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="mt-6 rounded-xl border border-ember-500/25 bg-ember-500/5 px-4 py-3 text-sm leading-6 text-zinc-300">
          Everything on this page is copy-paste ready for{' '}
          <strong className="font-semibold text-white">
            {isWindows
              ? 'Windows x64 (PowerShell)'
              : isMac
                ? 'macOS (bash or zsh)'
                : 'Linux x64 (bash or sh)'}
          </strong>
          . Switch the platform selector to see the other commands.
          <span className="mt-2 block text-zinc-400">
            <strong className="font-semibold text-zinc-200">Option A:</strong> paste one command.{' '}
            <strong className="font-semibold text-zinc-200">Option B:</strong> download the archive, extract it, and
            run the installer. After either option, open a new terminal and verify the tools.
          </span>
        </div>
      </header>

      <div className="mt-12 space-y-12">
        <PageSection id="one-command" eyebrow="Option A · Fastest" title="Install with one command">
          <p>
            Paste this command in PowerShell (Windows) or a terminal (Linux). It downloads the archive from this site,
            extracts it, runs the same installer, adds <InlineCode>emberc</InlineCode> and <InlineCode>forge</InlineCode>{' '}
            to your user <InlineCode>PATH</InlineCode>, and removes the temporary folder.
          </p>
          {origin === '' ? (
            <p className="text-sm text-zinc-500">Preparing the command…</p>
          ) : oneCommand ? (
            <>
              <CodeBlock
                language={platform === 'windows' ? 'powershell' : 'console'}
                code={oneCommand}
                html={plainHtml(oneCommand)}
              />
              <p>
                When the command finishes, close this terminal, open a new terminal, and go to{' '}
                <a href="#verify" className={INLINE_LINK}>
                  Verify
                </a>
                . No administrator rights are needed; only your user <InlineCode>PATH</InlineCode> changes.
              </p>
              <p className="text-sm leading-6 text-zinc-400">
                This command downloads and runs an installer script, so Windows SmartScreen or antivirus may ask for
                confirmation. If you want to review the installer first, use{' '}
                <a href="#install" className={INLINE_LINK}>
                  Option B
                </a>
                . The Linux command needs <InlineCode>curl</InlineCode> and <InlineCode>tar</InlineCode>.
              </p>
            </>
          ) : (
            <p>
              macOS has no prebuilt archive yet, so there is no one-command download. Use the{' '}
              <a href="#source-build" className={INLINE_LINK}>
                build from source
              </a>{' '}
              steps below.
            </p>
          )}
        </PageSection>

        <PageSection id="prerequisites" eyebrow="Before you start" title="What you need">
          <p>
            <InlineCode>rustc</InlineCode> 1.85 or newer is required at run time:{' '}
            <InlineCode>emberc</InlineCode> invokes it to compile each Ember program. Install Rust from{' '}
            <a href="https://rustup.rs" target="_blank" rel="noreferrer" className={INLINE_LINK}>
              rustup.rs
            </a>{' '}
            if you do not have it. <InlineCode>emberc</InlineCode> checks <InlineCode>PATH</InlineCode> first, then{' '}
            <InlineCode>~/.cargo/bin</InlineCode>; if <InlineCode>rustc</InlineCode> lives anywhere else, set{' '}
            <InlineCode>EMBER_RUSTC</InlineCode> to its full path (see{' '}
            <a href="#troubleshooting" className={INLINE_LINK}>
              Troubleshooting
            </a>
            ).
          </p>
          <p>
            <InlineCode>cargo</InlineCode> is not needed for the one-command install or the archive download. It is
            only needed if you build Ember and Forge from source (macOS, or the fallback below). <InlineCode>git</InlineCode> is optional: it is only needed for{' '}
            <InlineCode>forge registry sync</InlineCode>, which clones or updates the package registry index.
          </p>
          <Snippet snippets={snippets} id="prereq" />
          <p>
            {isMac ? (
              <>
                On macOS, also install the Xcode Command Line Tools (<InlineCode>xcode-select --install</InlineCode>)
                so <InlineCode>rustc</InlineCode> has a linker.
              </>
            ) : (
              <>
                Nothing else is needed for the downloadable archive. If you plan to compile Ember programs, make sure
                your Rust toolchain has a working linker (the default Rust installation sets this up).
              </>
            )}
          </p>
        </PageSection>

        <PageSection id="install" eyebrow="Option B · Manual download" title="Download, extract, and install">
          {download ? (
            <div className="space-y-8">
              <Step number="1" title={`Download the ${platformLabel} archive`}>
                <p>
                  Click the download button at the top of the page, or click{' '}
                  <a href={download.url} download className={INLINE_LINK}>
                    {download.archive}
                  </a>{' '}
                  here, to save the archive to your Downloads folder. It contains both tools, the installer, and a
                  short README. Nothing is fetched from GitHub during installation.
                </p>
              </Step>

              <Step number="2" title="Extract the archive and run the installer">
                <p>
                  The commands below assume the archive was saved to your Downloads folder; adjust the path if your
                  browser saved it elsewhere.{' '}
                  {isWindows
                    ? 'The installer copies emberc.exe and forge.exe to %USERPROFILE%\\.ember\\bin and adds that directory to your user PATH once. It needs no administrator rights.'
                    : 'The installer copies emberc and forge to ~/.local/bin with executable permissions and appends the PATH export line once to ~/.profile, ~/.bashrc and ~/.zshrc (creating ~/.profile if missing).'}
                </p>
                <Snippet snippets={snippets} id={isWindows ? 'download.windows' : 'download.linux'} />
              </Step>

              <Step number="3" title="Open a new terminal">
                <p>
                  PATH changes only apply to new terminals. Close the current terminal, open a fresh one, and continue
                  with{' '}
                  <a href="#verify" className={INLINE_LINK}>
                    Verify
                  </a>{' '}
                  below. The extracted folder can be deleted afterwards; keep the archive if you want to reinstall
                  without downloading again.
                </p>
              </Step>
            </div>
          ) : (
            <div className="space-y-4">
              <p>
                There is no prebuilt macOS archive to download yet. Follow the{' '}
                <a href="#source-build" className={INLINE_LINK}>
                  build from source
                </a>{' '}
                steps below; they compile <InlineCode>emberc</InlineCode> and <InlineCode>forge</InlineCode> with
                Cargo and install them to the same per-user locations as the archived installers.
              </p>
              <p>
                On Windows or Linux? Switch the platform selector at the top of the page to download the prebuilt
                archive directly from this site.
              </p>
            </div>
          )}
        </PageSection>

        <PageSection id="verify" eyebrow="Last step" title="Verify the installation">
          <p>
            Open a new terminal first, because PATH changes only apply to new terminals. Then run these two commands.
            You should see <InlineCode>emberc 0.1.0</InlineCode> and <InlineCode>forge 0.1.0</InlineCode>.
          </p>
          <Snippet snippets={snippets} id="verify" />
          <p>
            If either command is not recognised, see{' '}
            <a href="#troubleshooting" className={INLINE_LINK}>
              Troubleshooting
            </a>
            .
          </p>
        </PageSection>

        <PageSection id="quick-start" eyebrow="Try it" title="Quick start">
          <p>
            Create a new project with Forge, then build and run it. Forge writes a <InlineCode>Forge.toml</InlineCode>{' '}
            manifest and a starter <InlineCode>src/main.emb</InlineCode>, and calls <InlineCode>emberc</InlineCode> for
            you.
          </p>
          <Snippet snippets={snippets} id="quickStart" />
          <p>
            Next steps: read the{' '}
            <Link href="/docs/ember/overview" className={INLINE_LINK}>
              Ember overview
            </Link>
            , try the{' '}
            <Link href="/docs/ember/examples" className={INLINE_LINK}>
              examples index
            </Link>
            , or browse the{' '}
            <Link href="/docs/forge/cli" className={INLINE_LINK}>
              Forge CLI reference
            </Link>
            .
          </p>
        </PageSection>

        <PageSection id="uninstall" eyebrow="Remove" title="Uninstall Ember and Forge">
          <p>
            The downloadable installers and the source build both only copy two binaries and add one{' '}
            <InlineCode>PATH</InlineCode> entry, so uninstalling means removing exactly those. The commands below
            remove <InlineCode>emberc</InlineCode> and <InlineCode>forge</InlineCode>, remove the{' '}
            <InlineCode>PATH</InlineCode> entry that the installer added, and leave your Ember projects, their{' '}
            <InlineCode>target/</InlineCode> folders and any source checkouts untouched.
          </p>
          <Snippet snippets={snippets} id={unixKey === 'windows' ? 'uninstall.windows' : 'uninstall.unix'} />
          <ul className="list-disc space-y-2 pl-6 marker:text-ember-500">
            <li>
              {isWindows
                ? '%USERPROFILE%\\.ember\\bin is removed only if it is empty after the two executables are deleted, so other files placed there are kept.'
                : '~/.local/bin itself is kept because other tools may live there. If ~/.local/bin was already on your PATH before installing, skip the PATH-removal loop so you keep your existing setting.'}
            </li>
            <li>
              Forge stores its global directory at{' '}
              <InlineCode>{isWindows ? '%USERPROFILE%\\.forge' : '~/.forge'}</InlineCode> unless the{' '}
              <InlineCode>FORGE_HOME</InlineCode> environment variable is set, in which case Forge uses that path
              instead. The optional line in the script deletes the default directory (config, cache and the synced
              registry index); delete your <InlineCode>FORGE_HOME</InlineCode> path too if you set one.
            </li>
            <li>
              The Rust toolchain, downloaded archives, extracted folders and your project files are not removed. If you
              no longer need Forge&apos;s registry data but want to keep the tools, leave the optional delete line
              commented out.
            </li>
            <li>
              After uninstalling, open a new terminal so the updated <InlineCode>PATH</InlineCode> is used.
            </li>
          </ul>
        </PageSection>

        <PageSection id="troubleshooting" eyebrow="Help" title="Troubleshooting">
          <dl className="space-y-5">
            <div>
              <dt className="font-semibold text-white">
                <InlineCode>{isWindows ? "'emberc' is not recognized" : 'emberc: command not found'}</InlineCode>
              </dt>
              <dd className="mt-1 text-zinc-400">
                PATH changes only apply to new terminals. Open a fresh one and check that{' '}
                <InlineCode>{isWindows ? '%USERPROFILE%\\.ember\\bin' : '~/.local/bin'}</InlineCode> is on{' '}
                <InlineCode>PATH</InlineCode> (<InlineCode>$env:Path -split &apos;;&apos;</InlineCode> on Windows,{' '}
                <InlineCode>echo $PATH</InlineCode> on macOS/Linux). Re-running the installer is safe: it overwrites
                the binaries and does not add a duplicate <InlineCode>PATH</InlineCode> entry.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-white">emberc cannot find rustc</dt>
              <dd className="mt-1 text-zinc-400">
                <InlineCode>emberc</InlineCode> looks for <InlineCode>rustc</InlineCode> on{' '}
                <InlineCode>PATH</InlineCode> and then in <InlineCode>~/.cargo/bin</InlineCode>. If your toolchain is
                elsewhere, point <InlineCode>EMBER_RUSTC</InlineCode> at the executable:{' '}
                {isWindows ? (
                  <>
                    <InlineCode>$env:EMBER_RUSTC = (Get-Command rustc).Source</InlineCode> in PowerShell, or set it
                    permanently through the user environment variables.
                  </>
                ) : (
                  <>
                    <InlineCode>export EMBER_RUSTC=&quot;$(command -v rustc)&quot;</InlineCode> in your shell, or add
                    that line to your shell profile.
                  </>
                )}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-white">Forge cannot find the Ember compiler</dt>
              <dd className="mt-1 text-zinc-400">
                Forge resolves <InlineCode>emberc</InlineCode> from the <InlineCode>EMBERC</InlineCode> environment
                variable first, then <InlineCode>PATH</InlineCode>, then the directory next to{' '}
                <InlineCode>forge</InlineCode>, then sibling <InlineCode>EMBER/target/release</InlineCode> and{' '}
                <InlineCode>EMBER/target/debug</InlineCode> folders in ancestor directories. Installing both binaries
                into the same directory is enough; otherwise set <InlineCode>EMBERC</InlineCode> to the full path of{' '}
                <InlineCode>{isWindows ? 'emberc.exe' : 'emberc'}</InlineCode>.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-white">
                <InlineCode>forge registry sync</InlineCode> fails
              </dt>
              <dd className="mt-1 text-zinc-400">
                Registry sync is git-based. Install <InlineCode>git</InlineCode> and make sure it is on{' '}
                <InlineCode>PATH</InlineCode>, or skip sync if you only create and build local projects.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-white">The download looks corrupted</dt>
              <dd className="mt-1 text-zinc-400">
                Compare the archive hash against{' '}
                <a href={CHECKSUMS_URL} className={INLINE_LINK}>
                  SHA256SUMS
                </a>
                : use <InlineCode>sha256sum ember-*.tar.gz</InlineCode> on Linux or{' '}
                <InlineCode>Get-FileHash .\ember-*.zip -Algorithm SHA256</InlineCode> in PowerShell. If they differ,
                download the archive again.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-white">The source build fails with an edition 2024 error</dt>
              <dd className="mt-1 text-zinc-400">
                Only source builds need Cargo. Forge&apos;s workspace requires Rust 1.85 or newer. Run{' '}
                <InlineCode>rustup update</InlineCode>, open a new terminal, check{' '}
                <InlineCode>rustc --version</InlineCode>, then retry the source build steps.
              </dd>
            </div>
          </dl>
        </PageSection>

        <PageSection id="source-build" eyebrow="Fallback" title="Build and install from source">
          <p>
            Use this path on macOS, or if you prefer compiling locally on Windows or Linux. You need Cargo and Rust
            1.85+ (for example through <InlineCode>rustup</InlineCode>; run <InlineCode>rustup update</InlineCode> on
            an existing toolchain), plus <InlineCode>git</InlineCode> to clone the two public repositories.
          </p>
          <div className="space-y-8">
            <Step number="1" title="Clone the source checkouts side by side">
              <p>
                Keep the <InlineCode>EMBER</InlineCode> and <InlineCode>FORGE</InlineCode> checkouts in one parent
                directory. Forge can discover a sibling <InlineCode>EMBER/target</InlineCode> build, and the commands
                below use paths relative to that parent.
              </p>
              <Snippet snippets={snippets} id={isWindows ? 'source.windows' : 'source.unix'} />
            </Step>

            <Step number="2" title="Build both tools in release mode">
              <p>
                The first build compiles the Ember compiler crates and the Forge CLI plus their dependencies. The
                compiled binaries land in each workspace&apos;s <InlineCode>target/release</InlineCode> directory as{' '}
                <InlineCode>{isWindows ? 'emberc.exe' : 'emberc'}</InlineCode> and{' '}
                <InlineCode>{isWindows ? 'forge.exe' : 'forge'}</InlineCode>.
              </p>
              <Snippet snippets={snippets} id={isWindows ? 'build.windows' : 'build.unix'} />
            </Step>

            <Step number="3" title="Install the binaries and update PATH">
              <p>
                Copy both binaries into a per-user directory and add that directory to your user{' '}
                <InlineCode>PATH</InlineCode>.{' '}
                {isWindows
                  ? 'The destination is %USERPROFILE%\\.ember\\bin and the user PATH is updated through the .NET Environment API, so no administrator rights are needed.'
                  : 'The destination is ~/.local/bin. The exact export line is appended once to ~/.profile, ~/.bashrc and ~/.zshrc (whichever exist; ~/.profile is created if missing), so bash, zsh and login shells all pick it up.'}
              </p>
              <Snippet snippets={snippets} id={isWindows ? 'sourcePath.windows' : 'sourcePath.unix'} />
              <p>
                Open a new terminal so the updated <InlineCode>PATH</InlineCode> takes effect (if it was already
                open, sign out and back in). Because the binaries are copied, the <InlineCode>target/</InlineCode>{' '}
                folders and the source checkouts are no longer needed to run the tools; keep them if you plan to
                rebuild or upgrade.
              </p>
            </Step>
          </div>
        </PageSection>
      </div>
    </div>
  );
}
