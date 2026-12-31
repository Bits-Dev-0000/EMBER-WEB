---
title: "1.1 Installation"
description: "Download Ember and Forge, verify the archives, install, and confirm the toolchain works."
---

This chapter installs the two tools you use for the rest of the book: `emberc` (the Ember compiler) and `forge` (the Forge CLI).

## How it works

Prebuilt archives are published for **Windows x64** and **Linux x64** on the [install page](/install). Each archive contains `emberc`, `forge`, an installer script, and a short README. The installer copies both binaries into a per-user directory and adds that directory to your `PATH`. No administrator rights are needed.

`rustc` **1.85 or newer** is required at run time. `emberc` invokes `rustc` to compile each Ember program. Cargo is only needed if you build Ember and Forge from source.

### Windows x64

```powershell
Expand-Archive "$env:USERPROFILE\Downloads\ember-0.1.0-x86_64-pc-windows-gnu.zip" "$env:USERPROFILE\Downloads\ember-0.1.0"
cd "$env:USERPROFILE\Downloads\ember-0.1.0"
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

The installer copies `emberc.exe` and `forge.exe` to `%USERPROFILE%\.ember\bin`.

### Linux x64

```bash
mkdir -p ~/Downloads/ember-0.1.0
tar -xzf ~/Downloads/ember-0.1.0-x86_64-unknown-linux-musl.tar.gz -C ~/Downloads/ember-0.1.0
cd ~/Downloads/ember-0.1.0
sh ./install.sh
```

The installer copies `emberc` and `forge` to `~/.local/bin` and adds the `PATH` line to `~/.profile`, `~/.bashrc`, and `~/.zshrc` once.

### macOS and source builds

There is no prebuilt macOS archive yet. On macOS, build both tools from source with Rust 1.85+ and the Xcode Command Line Tools. The full source steps (clone the two repositories side by side, build in release mode, copy the binaries, update `PATH`) are on the [install page](/install#source-build).

### Verify

Open a new terminal, then run:

```bash
emberc --version
forge --version
```

`emberc --version` (and `-V`) prints `emberc 0.1.0`. `forge --version` prints the Forge version.

### Uninstall

The installers only copy two binaries and add one `PATH` entry. Uninstall removes those exact items. The [install page](/install#uninstall) has copy-paste scripts for Windows and Unix that also show how to delete Forge's global directory (`~/.forge`, or `FORGE_HOME` if set) only if you want to.

## Pros

- Direct downloads work without Git or a GitHub clone.
- Installers do not need administrator rights and do not duplicate `PATH` entries on re-run.
- Both tools install into the same directory, so Forge finds `emberc` next to itself.

## Cons

- macOS users must build from source.
- `rustc` is still required at run time; the archives do not bundle it.
- Windows requires PowerShell for the installer.

## Consistency implications

`emberc` looks for `rustc` on `PATH` and then in `~/.cargo/bin`. If your toolchain lives elsewhere, set `EMBER_RUSTC` to its full path. Forge looks for `emberc` in `EMBERC`, then `PATH`, then the directory next to `forge`, then sibling `EMBER/target/release` and `EMBER/target/debug` directories.

## Effects

After installation, you can compile single files with `emberc` and manage projects with `forge`. The download archives and checksums (`SHA256SUMS`) are served from this site under `/downloads/`.
