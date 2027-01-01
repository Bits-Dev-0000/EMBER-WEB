---
title: "16. Packages and Toolchain"
description: "Forge.toml, forge.lock, registry resolution, cache, and installing Ember tools."
---

Forge manages both the Ember project and its dependencies. This chapter covers the manifest, the lockfile, the seeded registry, and the package cache.

## How it works

### Manifest: `Forge.toml`

```toml
[package]
name = "hello-ember"
version = "0.1.0"
edition = "2026"
description = "A new Forge project"

[dependencies]
serde = "^1.0"
json = "1.0.0"

[build]
entry = "src/main.emb"
target = "native"
optimization = "development"
```

- `[package]` requires `name`, `version`, `edition`, and `description`. Names start with a lowercase ASCII letter and contain only lowercase letters, digits, `-`, and `_`.
- `[dependencies]` is optional. Each entry maps a package name to a version requirement.
- `[build]` sets `entry` (default `src/main.emb`), `target` (`native`), and `optimization` (default `development`). `forge build` writes the binary to `target/<optimization>/<name>`.
- The manifest is always `Forge.toml` with a capital **F**.

### Requirement forms

Requirements support `*`, caret (`^1.0`), tilde (`~1.0`), exact (`=1.0.0`), comparisons (`>=1.0`, `<2.0`), bare partial or full versions (`1`, `1.0`, `1.0.0`), and comma-separated lists (`>=1.0, <2.0`). The highest version that satisfies the requirement is chosen.

### Lockfile: `forge.lock`

`forge install` uses `forge.lock` when it still satisfies `Forge.toml`; otherwise it resolves fresh. `forge update` re-resolves from scratch within manifest constraints and rewrites the lockfile. The lockfile records the chosen versions and SHA-256 checksums so repeated installs are reproducible.

### Registry and cache

- The registry is a directory with an index and `.emb` payload files. Seeded packages include `serde` (1.0.0, 1.0.219), `http` (0.2.0, 0.3.0), `json` (1.0.0), `math` (0.1.0, 0.2.0), and `text` (1.0.0). `http 0.3.0` and `json 1.0.0` depend on `serde ^1.0`.
- Payloads are plain text `<name>-<version>.emb` files.
- A downloaded archive is verified by SHA-256, cached at `<forge_home>/pkg/cache/<hex>`, and unpacked into `.forge/deps/<name>/` so `emberc` can import its modules.
- Forge's global directory is `~/.forge` (or `%USERPROFILE%\.forge` on Windows), overridden by `FORGE_HOME`.
- The default registry is hosted over HTTP at `https://forge-registry.vercel.app`; Forge fetches it with system `curl`. `FORGE_REGISTRY` or `<forge_home>/registry-url` can point to another HTTP registry. Git-hosted and local registry directories are also supported through `forge registry sync` with Git.
- Only registry dependencies are supported; one version per package is installed. Modules from installed packages load during `forge build`, `run`, `check`, `test`, and `doc` via `EMBER_DEPS`.

### Useful commands

```console
$ forge add serde
$ forge remove serde
$ forge install
$ forge update
$ forge search http
$ forge info http
$ forge tree
$ forge registry sync
$ forge cache path
$ forge cache clean
```

## Pros

- Manifest and lockfile are small, readable text files.
- SHA-256 verification protects payload integrity.
- Semantic-version resolution and lockfile reuse give reproducible installs.

## Cons

- `forge build`, `run`, `check`, `test`, and `doc` pass `.forge/deps` to `emberc`; other direct `emberc` calls need `EMBER_DEPS` set to import packages.
- One version per package: no side-by-side versions.
- `forge registry sync` needs `curl` for HTTP registries (the default) and Git for git/local registry directories.

## Consistency implications

Because installed packages unpack into `.forge/deps/<name>/`, import them by package name (for example `import rand::lib as rand`) after `forge install`. Because one version per package is resolved, diamond dependencies with incompatible ranges fail resolution. Because lockfile reuse depends on manifest satisfaction, changing a requirement triggers a fresh resolve.

## Effects

Use `Forge.toml` to record intent and `forge.lock` to pin results. Run `forge install` after editing dependencies. Put the cache under `FORGE_HOME` when you need a clean, isolated environment. See the [package manager](/docs/forge/package-manager) and [registry](/docs/forge/registry) references for formats.
