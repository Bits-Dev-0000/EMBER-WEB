---
title: "1.1 Installation"
description: "Download Ember and Forge, verify the archives, install, and confirm the toolchain works."
---

This chapter installs the two tools you use for the rest of the book: `emberc` (the Ember compiler) and `forge` (the Forge CLI).

## Before you start

You need **Rust 1.85 or newer** (`rustc`) to compile Ember programs. `emberc` calls `rustc` every time it builds a program, so `rustc` must be on your `PATH`, in `~/.cargo/bin`, or named by `EMBER_RUSTC`. You can install Rust from [rustup.rs](https://rustup.rs).

You do **not** need Cargo unless you build Ember and Forge from source. You do **not** need administrator rights for the prebuilt installers.

## How it works

Pick one of two options for **Windows x64** or **Linux x64**:

- **Option A — one command:** paste one line. It downloads the archive, runs the installer, adds the tools to your user `PATH`, and removes the temporary folder.
- **Option B — manual download:** download the archive, extract it, and run the included installer script.

Both options run the same installer. On **macOS** there is no prebuilt archive yet, so build from source.

### Option A: one command

Windows x64 (PowerShell):

```powershell
$d = Join-Path $env:TEMP 'ember-install'; Remove-Item $d -Recurse -Force -ErrorAction SilentlyContinue; New-Item -ItemType Directory -Path $d | Out-Null; Invoke-WebRequest '<site>/downloads/ember-0.1.0-x86_64-pc-windows-gnu.zip' -OutFile "$d\ember.zip"; Expand-Archive "$d\ember.zip" $d -Force; powershell -ExecutionPolicy Bypass -File "$d\install.ps1"; Remove-Item $d -Recurse -Force
```

Linux x64 (bash or sh, needs `curl` and `tar`):

```console
d=$(mktemp -d) && curl -fsSL '<site>/downloads/ember-0.1.0-x86_64-unknown-linux-musl.tar.gz' -o "$d/ember.tar.gz" && tar -xzf "$d/ember.tar.gz" -C "$d" && (cd "$d" && sh ./install.sh) && rm -rf "$d"
```

Replace `<site>` with this website's address. The [install page](/install#one-command) fills it in for you.

This command downloads and runs an installer script, so Windows SmartScreen or antivirus may ask for confirmation. Use Option B if you want to review the installer first.

### Option B: manual download

Download the archive from the [install page](/install):

- Windows: `ember-0.1.0-x86_64-pc-windows-gnu.zip`
- Linux: `ember-0.1.0-x86_64-unknown-linux-musl.tar.gz`

Each archive contains `emberc`, `forge`, an installer script (`install.ps1` or `install.sh`), and a short README.

Windows x64 (PowerShell):

```powershell
Expand-Archive "$env:USERPROFILE\Downloads\ember-0.1.0-x86_64-pc-windows-gnu.zip" "$env:USERPROFILE\Downloads\ember-0.1.0"
cd "$env:USERPROFILE\Downloads\ember-0.1.0"
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

Linux x64:

```bash
mkdir -p ~/Downloads/ember-0.1.0
tar -xzf ~/Downloads/ember-0.1.0-x86_64-unknown-linux-musl.tar.gz -C ~/Downloads/ember-0.1.0
cd ~/Downloads/ember-0.1.0
sh ./install.sh
```

Where the installer puts the tools:

- Windows: `%USERPROFILE%\.ember\bin`
- Linux: `~/.local/bin`

It adds that folder to your user `PATH` once. You can delete the extracted folder afterwards.

### Verify

Open a **new terminal** (PATH changes only apply to new terminals), then run:

```bash
emberc --version
forge --version
```

`emberc --version` (and `-V`) prints `emberc 0.1.0`. `forge --version` prints the Forge version.

### macOS and source builds

On macOS, use the [build from source](/install#source-build) steps. Keep the `EMBER` and `FORGE` checkouts side by side, build both in release mode with Cargo, then copy `emberc` and `forge` to `~/.local/bin` and add that folder to `PATH`.

### Uninstall

The installers only copy two binaries and add one `PATH` entry. Uninstall removes exactly those. The [install page](/install#uninstall) has copy-paste scripts for Windows and Unix that also show how to delete Forge's global directory (`~/.forge`, or `FORGE_HOME` if set) only if you want to.

## Pros

- Direct downloads work without Git or a GitHub clone.
- The installers do not need administrator rights and do not duplicate `PATH` entries on re-run.
- Both tools install into the same directory, so Forge finds `emberc` next to itself.
- Option A installs everything in one step.

## Cons

- macOS users must build from source.
- `rustc` is still required at run time; the archives do not bundle it.
- Windows requires PowerShell for the installer.
- The one-command option runs a downloaded script, so security tools may warn.

## Consistency implications

`emberc` looks for `rustc` on `PATH` and then in `~/.cargo/bin`. If your toolchain lives elsewhere, set `EMBER_RUSTC` to its full path. Forge looks for `emberc` in `EMBERC`, then `PATH`, then the directory next to `forge`, then sibling `EMBER/target/release` and `EMBER/target/debug` directories.

## Effects

After installation, you can compile single files with `emberc` and manage projects with `forge`. The download archives and checksums (`SHA256SUMS`) are served from this site under `/downloads/`.
